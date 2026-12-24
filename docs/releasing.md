# Releasing the Marionette Storybook framework

This is a manual release runbook, not a publish
workflow. Packing and testing are safe to do now; publishing needs separate
maintainer approval. Opening or merging a PR never publishes a package.

## Prepare the first release

- The framework publishes as `storybook-marionette-vite`. Check the public
  registry record and confirm publishing access. A 404 is not a reservation
  or proof that the account can publish.
- Use Storybook's major for the corresponding framework release line. Start
  with a beta and use the `next` npm tag rather than declaring it stable.
  Advertise only the peer combinations verified in
  [compatibility](compatibility.md).
- In a release PR, set the framework version and remove `private` from
  `package/package.json` only. Keep the root and example workspaces private.
  Update the consumer's workspace version and the lockfile, and review the
  resulting diff. Keep registry install instructions qualified until the
  package is actually available.
- Draft release notes with the version and tag, supported versions, new or
  changed workflows, any breaking changes and how to upgrade, and known
  limits. On the first release call out the experimental features and the
  absence of Storybook CLI auto-detection.

## Pack once and test that archive

From a clean checkout of the approved release commit, using the supported Node
version and npm:

```sh
npm ci
npm exec -- playwright install chromium
# On a fresh Linux runner, use: npm exec -- playwright install --with-deps chromium

release_dir=$(mktemp -d)
npm pack --workspace package --ignore-scripts --json \
  --pack-destination "$release_dir" > "$release_dir/pack.json"
archive_name=$(node -p 'Object.values(require(process.argv[1]))[0].filename' "$release_dir/pack.json")
release_name=$(node -p 'Object.values(require(process.argv[1]))[0].name' "$release_dir/pack.json")
release_version=$(node -p 'Object.values(require(process.argv[1]))[0].version' "$release_dir/pack.json")
expected_integrity=$(node -p 'Object.values(require(process.argv[1]))[0].integrity' "$release_dir/pack.json")
archive="$release_dir/$archive_name"

npm run test:packed -- --tarball "$archive" --integrity "$expected_integrity"
# On Node 26, qualify the upgrade using the same archive and integrity.
STORYBOOK_CONSUMER_PROFILE=current npm run test:packed -- \
  --tarball "$archive" --integrity "$expected_integrity"
```

The check installs that archive, not a repack, outside the workspace. It verifies
the npm file list and SHA-512 integrity, checks the consumer's installed
integrity, imports the framework, typechecks the sample, and runs the example's
build and browser tests. Keep the archive and `pack.json` together with the
commit SHA and test results. A new archive or changed source requires a new
verification. Review the file list in `pack.json`; no examples, credentials,
customer data, or unrelated files should ship.

## Registry preflight and publication

Use the [npm publish documentation](https://docs.npmjs.com/cli/v11/commands/npm-publish/)
for the approved account's authentication and 2FA flow. Confirm the account is
authorized for the exact name or scope and that the version does not already
exist. Do not proceed after a network or authentication error.

```sh
registry=https://registry.npmjs.org/
npm whoami --registry "$registry"
npm view "$release_name" versions dist-tags --json --registry "$registry"
npm view "$release_name@$release_version" version --registry "$registry"
npm publish "$archive" --access public --tag next --registry "$registry" --dry-run
```

The version lookup must finish with a registry 404 for that exact version
before proceeding. If it returns a version, stop: npm versions cannot be
overwritten. Confirm that the approved package, version, registry, dist-tag,
and tested integrity are still the same. Only then, and only with approval
for the public release, run:

```sh
npm publish "$archive" --access public --tag next --registry "$registry"
```

Use the credential prompt or approved publishing environment. Do not paste
tokens or one-time codes into issues, commits, or logs. For a later automated
release workflow, prefer [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
where supported, using an approval-gated job and the same tested archive. Do
not add a publish step to pull-request CI.

## Verify what consumers get

```sh
actual_integrity=$(npm view "$release_name@$release_version" dist.integrity --registry "$registry")
test "$actual_integrity" = "$expected_integrity"
npm view "$release_name" dist-tags --json --registry "$registry"

registry_dir=$(mktemp -d)
npm pack "$release_name@$release_version" --ignore-scripts --registry "$registry" --pack-destination "$registry_dir"
npm run test:packed -- --tarball "$registry_dir/$archive_name" --integrity "$expected_integrity"
```

Run the documented install and first-story instructions in a clean consumer
using the exact registry version. Only after these checks pass should the
release notes, README npm commands and badges advertise it as available.
For a starter update, change the framework pin in `starter/template/package.json` and the
version references in the README and [getting-started guide](getting-started.md)
after the new npm package is available. Commit those and any starter fixes
before updating the README's archive SHA. Pin that public commit in a
follow-up. Merge the PR with **Create a merge commit**, not squash or rebase,
so the pinned source commit is an ancestor of `main` and stays reachable after
the PR branch is deleted. Advance the archive SHA for starter fixes even when
the framework version is unchanged.

Before advertising the new SHA, run the exact README command on npm 12 in two
clean directories: one for JavaScript and one with `--ts` for TypeScript.
Follow the [starter checks](getting-started.md#start-a-new-project) in both
projects: build Storybook, run the browser interaction tests and built smoke
test, and run the TypeScript project's typecheck. Use the
[quickstart's teardown check](agent-quickstart.md#verify-the-story) in each
project to confirm that switching stories destroys the outgoing View once and
editing Controls keeps it alive.

Tag the release commit and link the tested versions and verification. Publishing
to npm does not submit the project to Storybook's community framework list.

If a published build is broken, stop onboarding users to it. Correct or remove
the affected dist-tag as appropriate, deprecate the broken version if needed,
and publish a new version after verification. Do not try to overwrite or
routinely unpublish a version.
