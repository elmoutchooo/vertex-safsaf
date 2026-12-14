import test from 'node:test';import assert from 'node:assert/strict';
import {projectTourPath,unbrandedProjectTitle} from '../lib/project-navigation.ts';
test('tour navigation uses only published tours or the existing Miraya exterior',()=>{
 assert.equal(projectTourPath('targa-island',false),undefined);
 assert.equal(projectTourPath('miraya',false),'/projects/miraya/360/exterieur');
 assert.equal(projectTourPath('miraya',true),'/projects/miraya/360');
});
test('custom SEO title retains its wording with one layout brand suffix',()=>{
 assert.equal(unbrandedProjectTitle('MIRAYA — Appartements & Villas à Marrakech | ALTARYS GROUP'),'MIRAYA — Appartements & Villas à Marrakech');
 assert.equal(unbrandedProjectTitle('Targa Island'),'Targa Island');
 assert.equal(unbrandedProjectTitle('Miraya | ALTARYS GROUP | ALTARYS GROUP'),'Miraya');
});
