const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../app/telemedicina-demo.tsx'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'telemedicina-demo.tsx',
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
});

function demo() {
  let state;
  let deps;
  let cleanup;
  let timer;
  let back = 0;
  const jsx = (type, props) => ({ type, props });
  const imports = {
    react: {
      useState: initial => {
        state ??= initial;
        return [state, next => { state = typeof next === 'function' ? next(state) : next; }];
      },
      useEffect: (effect, next) => {
        if (deps && next.every((v, i) => Object.is(v, deps[i]))) return;
        cleanup?.();
        cleanup = effect();
        deps = next;
      },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'expo-router': { useRouter: () => ({ canGoBack: () => true, back: () => { back++; } }) },
    '@expo/vector-icons': { Ionicons: 'Icon' },
    'react-native': {
      Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', View: 'View',
      StyleSheet: { create: x => x },
    },
    '@/constants/theme': { colors: {}, radius: {}, spacing: {} },
    '@/contexts/AuthContext': { useAuth: () => ({ token: 'fixture' }) },
  };
  const out = {};
  new Function('require', 'exports', 'setTimeout', 'clearTimeout', outputText)(
    name => {
      assert.ok(Object.hasOwn(imports, name), 'A demonstração não deve importar serviços externos');
      return imports[name];
    },
    out,
    (fn, delay) => { assert.ok(delay < 3000); timer = fn; return 1; },
    () => { timer = undefined; },
  );
  const flat = x => x == null ? [] : Array.isArray(x) ? x.flatMap(flat) : typeof x === 'object' ? [x, ...flat(x.props.children)] : [x];
  return {
    text: () => flat(out.default()).filter(x => typeof x === 'string').join(' '),
    press: () => flat(out.default()).find(x => x?.type === 'Pressable').props.onPress(),
    tick: () => timer?.(),
    backCount: () => back,
  };
}

test('local demo advances from queue to simulated room and then returns', () => {
  const d = demo();
  d.press();
  assert.match(d.text(), /Fila simulada/);
  d.tick();
  assert.match(d.text(), /Consulta simulada/);
  d.press();
  assert.match(d.text(), /Nenhuma consulta foi realizada ou cobrada/);
  d.press();
  assert.equal(d.backCount(), 1);
});

test('cancelled demo never advances to the simulated room', () => {
  const d = demo();
  d.press();
  assert.match(d.text(), /Fila simulada/);
  d.press();
  d.tick();
  assert.match(d.text(), /Simulação encerrada/);
  assert.doesNotMatch(d.text(), /Consulta simulada/);
});

test('home has one Rapidoc card with a single entry point', () => {
  const home = fs.readFileSync(path.join(__dirname, '../app/(tabs)/index.tsx'), 'utf8');
  assert.equal((home.match(/partner="rapidoc"/g) ?? []).length, 1);
  assert.match(home, /partner="rapidoc"\s+title="Telemedicina \/ Consultas"/);
});
