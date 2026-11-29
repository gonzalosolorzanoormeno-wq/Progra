const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

function protectedView(auth) {
  const source = fs.readFileSync(
    path.join(__dirname, '../src/components/ProtectedRole.jsx'),
    'utf8'
  );
  const { code } = transformSync(source, {
    loader: 'jsx',
    format: 'cjs',
    jsxFactory: 'testJsx',
  });
  const redirects = [];
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    require(name) {
      if (name === 'react') return { useEffect: (effect) => effect() };
      return { useAuth: () => auth };
    },
    testJsx: (type, props) => ({ type, props }),
    window: { location: { replace: (target) => redirects.push(target) } },
  });
  const result = module.exports.default({
    role: 'student',
    children: 'Contenido privado',
  });
  return { result, redirects };
}

test('Recargar una ruta privada espera la comprobación de la sesión', () => {
  const view = protectedView({ loading: true, currentUser: null });
  assert.equal(view.redirects.length, 0);
  assert.notEqual(view.result, 'Contenido privado');
});

test('Ruta privada permite el rol correcto y rechaza otros roles', () => {
  assert.equal(
    protectedView({ loading: false, currentUser: { role: 'student' } }).result,
    'Contenido privado'
  );
  assert.equal(
    protectedView({ loading: false, currentUser: { role: 'advisor' } }).redirects[0],
    '/acceso-denegado'
  );
  assert.equal(
    protectedView({ loading: false, currentUser: null }).redirects[0],
    '/login'
  );
});
