import test from 'node:test';
import assert from 'node:assert/strict';
import {findKnowledge} from '../lib/knowledge-search.ts';
const source=(content,published=true)=>({id:1,title:'Guide Targa',category:'Document · PDF',content,published});
test('retrieves relevant passage deep in a long document',()=>{const text=('Présentation générale. '.repeat(600))+'\nLa piscine ouvre à 09h00 et ferme à 20h00.\n';const result=findKnowledge('Quels sont les horaires piscine Targa ?',[source(text)],['Targa']);assert.match(result[0].text,/09h00/);assert.ok(result[0].text.length<=1000);});
test('unpublished and unrelated documents cannot answer',()=>{assert.deepEqual(findKnowledge('piscine',[source('La piscine ouvre à 9h.',false)]),[]);assert.deepEqual(findKnowledge('parking',[source('Le jardin est ouvert.')]),[]);});
test('project name alone does not replace live project data',()=>assert.deepEqual(findKnowledge('Targa',[source('Targa : résidence avec piscine')],['Targa']),[]));
test('handles accented and Arabic search text',()=>{assert.equal(findKnowledge('sécurité',[source('La sécurité est assurée jour et nuit.')]).length,1);assert.equal(findKnowledge('المسبح',[source('المسبح مفتوح صباحاً')]).length,1);});
