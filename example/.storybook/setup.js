import { DataApi } from '@mnjs/data';
import HtmlDomApi from '@mnjs/html/marionette';
import { setDataApi, setDomApi } from 'marionette';

setDataApi(DataApi);
setDomApi(HtmlDomApi);
