import * as THREE from '../../vendor/three/three.module.js';
import { SIZE, TALL } from './world.js';
import { atlas, tileFor, colourOf, TILE, COLUMNS } from './textures.js';

const CHUNK = 16;
// normal, how bright, which picture, and the four corners (with picture corners)
const FACES = [
  [[1, 0, 0], 0.82, 'side', [[1, 0, 1, 0, 0], [1, 0, 0, 1, 0], [1, 1, 1, 0, 1], [1, 1, 0, 1, 1]]],
  [[-1, 0, 0], 0.82, 'side', [[0, 0, 0, 0, 0], [0, 0, 1, 1, 0], [0, 1, 0, 0, 1], [0, 1, 1, 1, 1]]],
  [[0, 1, 0], 1, 'top', [[0, 1, 1, 0, 0], [1, 1, 1, 1, 0], [0, 1, 0, 0, 1], [1, 1, 0, 1, 1]]],
  [[0, -1, 0], 0.55, 'bottom', [[0, 0, 0, 0, 0], [1, 0, 0, 1, 0], [0, 0, 1, 0, 1], [1, 0, 1, 1, 1]]],
  [[0, 0, 1], 0.92, 'side', [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 1, 0, 1], [1, 1, 1, 1, 1]]],
  [[0, 0, -1], 0.7, 'side', [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]]],
];

export function createView(canvas, world) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9bd9ff');
  scene.fog = new THREE.Fog('#9bd9ff', 30, 62);
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 140);
  camera.rotation.order = 'YXZ';

  const texture = new THREE.CanvasTexture(atlas());
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, vertexColors: true });

  const chunks = new Map();
  function buildChunk(cx, cz) {
    const key = `${cx},${cz}`;
    const old = chunks.get(key);
    if (old) { scene.remove(old); old.geometry.dispose(); }
    const pos = [], uv = [], colour = [], index = [];
    for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) for (let y = 0; y < TALL; y++) {
      const block = world.get(x, y, z);
      if (!block) continue;
      for (const [n, light, face, corners] of FACES) {
        if (world.get(x + n[0], y + n[1], z + n[2]) || (y === 0 && n[1] < 0)) continue;
        const tile = tileFor(block, face);
        const tu = (tile % COLUMNS) / COLUMNS;
        const tv = 1 - (Math.floor(tile / COLUMNS) + 1) / COLUMNS;
        const inset = 1 / (TILE * COLUMNS);
        const first = pos.length / 3;
        for (const [dx, dy, dz, u, v] of corners) {
          pos.push(x + dx, y + dy, z + dz);
          uv.push(tu + inset + u * (1 / COLUMNS - 2 * inset), tv + inset + v * (1 / COLUMNS - 2 * inset));
          const shade = new THREE.Color().setScalar(light);
          colour.push(shade.r, shade.g, shade.b);
        }
        index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    geometry.setIndex(index);
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material);
    chunks.set(key, mesh);
    scene.add(mesh);
  }
  for (let cx = 0; cx < SIZE / CHUNK; cx++) for (let cz = 0; cz < SIZE / CHUNK; cz++) buildChunk(cx, cz);

  // Redraw only the chunks a changed block touches.
  function changed([x, , z]) {
    const keys = new Set();
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cx = Math.floor((x + dx) / CHUNK), cz = Math.floor((z + dz) / CHUNK);
      if (cx >= 0 && cz >= 0 && cx < SIZE / CHUNK && cz < SIZE / CHUNK) keys.add(`${cx},${cz}`);
    }
    for (const key of keys) buildChunk(...key.split(',').map(Number));
  }

  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)), new THREE.LineBasicMaterial({ color: '#ffffff' }));
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.98, 0.98), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 }));
  scene.add(outline, ghost);

  // Crumbs that fly when a block breaks.
  const cube = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  let crumbs = [];
  function burst([x, y, z], block) {
    const paint = new THREE.MeshBasicMaterial({ color: colourOf(block) });
    for (let i = 0; i < 14; i++) {
      const mesh = new THREE.Mesh(cube, paint);
      mesh.position.set(x + Math.random(), y + Math.random(), z + Math.random());
      scene.add(mesh);
      crumbs.push({ mesh, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 4, age: 0 });
    }
  }

  const forward = new THREE.Vector3();
  return {
    changed,
    burst,
    // The direction from the eye through a point on the screen (u, v in 0..1).
    ray(u, v) {
      camera.updateMatrixWorld();
      forward.set(u * 2 - 1, 1 - v * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      return [forward.x, forward.y, forward.z];
    },
    place(player) {
      camera.position.set(player.x, player.y + 1.55, player.z);
      camera.rotation.set(-0.22, player.yaw, 0);
    },
    // target: the block aimed at; preview: { cell, block } when building.
    draw(dt, target, preview) {
      outline.visible = Boolean(target);
      if (target) outline.position.set(target[0] + 0.5, target[1] + 0.5, target[2] + 0.5);
      ghost.visible = Boolean(preview);
      if (preview) {
        ghost.position.set(preview.cell[0] + 0.5, preview.cell[1] + 0.5, preview.cell[2] + 0.5);
        ghost.material.color.set(colourOf(preview.block));
      }
      for (const c of crumbs) {
        c.age += dt;
        c.vy -= 12 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y += c.vy * dt;
        c.mesh.position.z += c.vz * dt;
        if (c.age > 0.8) scene.remove(c.mesh);
      }
      crumbs = crumbs.filter((c) => c.age <= 0.8);
      const { clientWidth: w, clientHeight: h } = canvas;
      if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      renderer.render(scene, camera);
    },
  };
}
