import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import ts from 'typescript';
import { getComponentIdFromEntry, getStoryImportPathFromEntry } from 'storybook/internal/common';
import { loadCsf } from 'storybook/internal/csf-tools';

function compilerOptions(path) {
  const defaults = {
    allowJs: true,
    strict: true,
    module: ts.ModuleKind.NodeNext,
    target: ts.ScriptTarget.ES2022,
  };
  const config = ts.findConfigFile(dirname(path), ts.sys.fileExists);
  if (!config) {return defaults;}
  const result = ts.readConfigFile(config, ts.sys.readFile);
  if (result.error) {return defaults;}
  // Read compiler settings, but add only this story and imports to the program.
  return ts.parseJsonConfigFileContent(result.config, ts.sys, dirname(config), defaults, config).options;
}

function describeType(type, summary) {
  const members = (type.isUnion() ? type.types : [type]).filter(
    member => !(member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)),
  );
  if (members.length > 0 && members.every(member => member.isStringLiteral() || member.isNumberLiteral())) {
    return { type: { name: 'enum', value: members.map(member => member.value) } };
  }
  if (members.length > 0 && members.every(member => member.flags & ts.TypeFlags.BooleanLike)) {
    return { type: { name: 'boolean' } };
  }
  if (members.length === 1 && members[0].flags & ts.TypeFlags.String) {
    return { type: { name: 'string' } };
  }
  if (members.length === 1 && members[0].flags & ts.TypeFlags.Number) {
    return { type: { name: 'number' } };
  }
  if (members.length === 1 && members[0].getCallSignatures().length > 0) {return { type: { name: 'function' }, control: false };}
  return { type: { name: 'other', value: summary }, control: false };
}

function isArgsObject(checker, type) {
  if (type.flags & ts.TypeFlags.TypeParameter) {
    const constraint = checker.getBaseConstraintOfType(type);
    return Boolean(constraint && constraint !== type && isArgsObject(checker, checker.getNonNullableType(constraint)));
  }
  if (type.isUnion()) {
    return type.types.every(member => isArgsObject(checker, member));
  }
  if (type.isIntersection()) {
    // An unconstrained T adds no known fields to T & { ... }; validate the
    // known members. Keep rejecting known scalar, array, and callable parts.
    const known = type.types.filter(member =>
      !(member.flags & ts.TypeFlags.TypeParameter) || checker.getBaseConstraintOfType(member),
    );
    return known.length > 0 && known.every(member => isArgsObject(checker, member));
  }
  return Boolean(type.flags & ts.TypeFlags.Object) &&
    !checker.isArrayType(type) && !checker.isTupleType(type) &&
    !type.getCallSignatures().length && !type.getConstructSignatures().length;
}

export function inferArgTypes(checker, signature, binding) {
  const param = signature.parameters[0];
  const declaration = param?.valueDeclaration;
  if (!declaration || !ts.isParameter(declaration) || declaration.dotDotDotToken) {return {};}
  const paramType = checker.getTypeOfSymbolAtLocation(param, binding);
  const constraint = paramType.flags & ts.TypeFlags.TypeParameter ? checker.getBaseConstraintOfType(paramType) : undefined;
  const argsType = checker.getNonNullableType(constraint ?? paramType);
  // A list or scalar is not a Storybook args object. Listing its properties would
  // turn Array/String prototype methods into controls.
  if (!isArgsObject(checker, argsType)) {return {};}
  return Object.fromEntries(argsType.getProperties().map(prop => {
    const name = prop.getName();
    const valueType = checker.getTypeOfSymbolAtLocation(prop, binding);
    const summary = checker.typeToString(valueType, binding, ts.TypeFormatFlags.NoTruncation);
    const { type, ...rest } = describeType(valueType, summary);
    return [name, {
      name,
      description: ts.displayPartsToString(prop.getDocumentationComment(checker)),
      type: { ...type, required: !(prop.flags & ts.SymbolFlags.Optional) },
      table: { type: { summary } },
      ...rest,
    }];
  }));
}

export function extractDocgen(input, cwd = process.cwd()) {
  const importPath = getStoryImportPathFromEntry(input.entry);
  if (!importPath || !/\.[cm]?[jt]sx?$/.test(importPath)) {return;}
  const path = resolve(cwd, importPath);
  const title = input.entry.title ?? 'Component';
  const csf = loadCsf(readFileSync(path, 'utf8'), { makeTitle: () => title, fileName: path }).parse();
  const name = csf._meta?.component;
  if (!name || !/^[$\p{ID_Start}][$\p{ID_Continue}]*$/u.test(name)) {return;}

  const program = ts.createProgram([path], compilerOptions(path));
  const source = program.getSourceFile(path);
  if (!source) {return;}
  const checker = program.getTypeChecker();
  const binding = checker.getSymbolsInScope(source, ts.SymbolFlags.Value | ts.SymbolFlags.Alias)
    .find(symbol => symbol.getName() === name);
  if (!binding) {return;}
  const component = binding.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(binding) : binding;
  const componentType = checker.getTypeOfSymbolAtLocation(component, source);
  // The value binding can be a variable; its type symbol owns the class expression.
  const classDeclarations = componentType.getSymbol()?.declarations;
  // Only describe an explicit constructor on this component, not its base View's options.
  const constructor = componentType.getConstructSignatures().find(candidate => {
    const declaration = candidate.getDeclaration();
    return declaration && ts.isConstructorDeclaration(declaration) &&
      classDeclarations?.includes(declaration.parent) && declaration.parameters[0]?.type;
  });
  const signature = constructor ?? componentType.getCallSignatures()[0];
  if (!signature) {return;}
  const description = ts.displayPartsToString(component.getDocumentationComment(checker));
  const argTypes = input.detail === 'basic' ? undefined : inferArgTypes(checker, signature, source);
  const apiDescription = argTypes && Object.values(argTypes).map(arg => {
    const name = arg.name.replaceAll('`', "'").replace(/\s+/g, ' ');
    const type = arg.table.type.summary.replaceAll('`', "'").replace(/\s+/g, ' ');
    return `- \`${name}\` (\`${type}\`, ${arg.type.required ? 'required' : 'optional'})${arg.description ? `: ${arg.description}` : ''}`;
  }).join('\n');
  return {
    id: getComponentIdFromEntry(input.entry),
    name,
    path: importPath,
    renderer: 'marionette',
    jsDocTags: {},
    ...(description ? { description } : {}),
    ...(argTypes ? { argTypes } : {}),
    ...(apiDescription ? { apiDescription } : {}),
  };
}

export function createDocgenProvider() {
  return next => async input => {
    const downstream = await next(input);
    let ours;
    try {
      ours = extractDocgen(input);
    } catch {
      // Do not make Storybook fail when a story uses forms this narrow provider cannot resolve.
      return downstream;
    }
    if (!ours || !downstream) {return downstream ?? ours;}
    return {
      ...ours,
      ...downstream,
      ...(ours.argTypes || downstream.argTypes
        ? { argTypes: { ...ours.argTypes, ...downstream.argTypes } }
        : {}),
    };
  };
}
