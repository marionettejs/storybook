import { DataApi, StateApi } from '@mnjs/data';
import HtmlDomApi from '@mnjs/html/marionette';
import { setDataApi, setDomApi, setStateApi } from 'marionette';

setDataApi(DataApi);
setDomApi(HtmlDomApi);
setStateApi(StateApi);
