import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCatalog} from './catalog.mjs';
test('public catalog excludes staff private fields, hidden and fired staff, and inactive services',()=>{
const data=normalizeCatalog({id:1,title:'Shop',phone:'123',coordinate_lat:59,coordinate_lon:30},[{id:1,name:'<b>Anna</b>',hidden:0,fired:0,user_id:42,user:{phone:'private'},information:'<script>bad</script>',avatar:'javascript:bad'},{id:2,hidden:1},{id:3,fired:1}],{services:[{id:10,title:'Cut',active:1,category_id:20,price_min:100,price_max:200},{id:11,active:0}],category:[{id:20,title:'Hair'},{id:21,title:'Hidden'}]});
assert.equal(data.staff.length,1);assert.equal(data.staff[0].name,'Anna');assert.equal(data.staff[0].image,'');assert.equal('user'in data.staff[0],false);assert.equal('user_id'in data.staff[0],false);assert.equal(data.services.length,1);assert.deepEqual(data.categories,[{id:20,title:'Hair'}]);assert.equal(data.services[0].priceMax,200);
});
