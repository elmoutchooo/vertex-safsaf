import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, Matrix4, Vector3} from 'three';
import {bakeModelTransform} from '../scripts/bake-model-transform.mjs';

for (const reflection of [-1, 1]) {
  test(`baked villa surfaces retain outward normals with scale ${reflection}`, () => {
    const geometry = new BoxGeometry(4, 2, 6).toNonIndexed();
    bakeModelTransform(geometry, new Matrix4().makeScale(reflection, 1, 1));
    const p = geometry.attributes.position, n = geometry.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const a = new Vector3().fromBufferAttribute(p, i);
      const b = new Vector3().fromBufferAttribute(p, i + 1);
      const c = new Vector3().fromBufferAttribute(p, i + 2);
      const face = b.sub(a).cross(c.sub(a)).normalize();
      assert.ok(face.dot(new Vector3().fromBufferAttribute(n, i)) > .999);
      assert.ok(face.dot(a) > 0, 'face must point away from the interior');
    }
    geometry.computeBoundingBox();
    assert.deepEqual(geometry.boundingBox.min.toArray(), [-2, -1, -3]);
    assert.deepEqual(geometry.boundingBox.max.toArray(), [2, 1, 3]);
  });
}
