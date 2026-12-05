import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {configureNavigation} from './navigation';
const menu = [{name:'Stories',href:'/articles',children:[{name:'Beauty',href:'/category/beauty',children:[{name:'Skin',href:'/articles?category=Beauty&tag=Skin'}]}]},{name:'Contact',href:'/contacts'}];
test('navigation preserves legacy defaults and supports explicit pages and individual exclusions',()=>{
 assert.deepEqual(configureNavigation(menu,{hiddenNavigation:[]}).map(i=>i.href),['/articles']);
 assert.deepEqual(configureNavigation(menu,{hiddenNavigation:[],navigationRoutes:['/contacts']}).map(i=>i.href),['/contacts']);
 const hidden=configureNavigation(menu,{hiddenNavigation:[],navigationRoutes:['/articles'],hiddenCategoryPaths:['/articles?category=Beauty&tag=Skin']});
 assert.equal(hidden[0].children?.length,1); assert.equal(hidden[0].children?.[0].children?.length,0);
 assert.equal(menu[0].children?.[0].children?.length,1);
});
