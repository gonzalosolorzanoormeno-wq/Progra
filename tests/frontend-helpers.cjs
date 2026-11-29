const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

function compile(file, modules, react) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const { code } = transformSync(source, {
    loader: file.endsWith('.jsx') ? 'jsx' : 'js',
    format: 'cjs',
    jsx: 'transform',
    jsxFactory: 'testJsx',
  });
  const module = { exports: {} };
  vm.runInNewContext(
    code,
    {
      module,
      exports: module.exports,
      require(name) {
        if (name === 'react') return react;
        if (!(name in modules)) throw new Error('Dependencia de prueba ausente: ' + name);
        return modules[name];
      },
      URL,
      URLSearchParams,
      Date,
      Intl,
      console,
      testJsx: (type, props) => props.value,
    },
    { filename: file }
  );
  return module.exports;
}

// Se ejecutan los Context reales; solo se controlan los hooks y sus efectos.
// Cada petición cruza la API real y PostgreSQL mediante el cliente HTTP recibido.
function frontendFixture(request) {
  const catalogs = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../src/data/catalogs.json'), 'utf8')
  );
  const data = {
    ...catalogs,
    researchLines: catalogs.research_lines,
    academicDegrees: catalogs.academic_degrees,
    deliveryPlanTemplates: catalogs.delivery_plan_templates,
  };
  const validation = compile('src/helpers/validation.js', {});
  const environment = {};
  const modules = {
    '../helpers/validation': validation,
    '../services/api': {
      async apiFetch(route, options = {}) {
        const result = await request(
          route,
          options.method || 'GET',
          options.body ? JSON.parse(options.body) : undefined
        );
        if (result.status >= 400) {
          const error = new Error(result.body.error);
          error.status = result.status;
          error.errors = result.body.errors || {};
          throw error;
        }
        return result.body;
      },
    },
    './DataContext': { useData: () => data },
    './AuthContext': { useAuth: () => environment.auth },
    './ProjectContext': { useProjects: () => environment.projects },
    './AdvisorContext': { useAdvisors: () => environment.advisors },
    './DeliverableContext': { useDeliverables: () => environment.deliverables },
  };

  function provider(name) {
    const states = [];
    let index = 0;
    const react = {
      createContext: () => ({ Provider: {} }),
      useContext: () => {},
      useEffect: () => {},
      useCallback: (fn) => fn,
      useMemo: (fn) => fn(),
      useState(initial) {
        const position = index++;
        if (!(position in states))
          states[position] = typeof initial === 'function' ? initial() : initial;
        return [
          states[position],
          (value) => {
            states[position] =
              typeof value === 'function' ? value(states[position]) : value;
          },
        ];
      },
    };
    const component = compile(`src/context/${name}Context.jsx`, modules, react)[
      `${name}Provider`
    ];
    return () => {
      index = 0;
      return component({});
    };
  }

  const providers = {
    auth: provider('Auth'),
    projects: provider('Project'),
    advisors: provider('Advisor'),
    deliverables: provider('Deliverable'),
    reviews: provider('Review'),
  };
  environment.render = () => {
    for (const [name, render] of Object.entries(providers)) environment[name] = render();
    return environment;
  };
  return environment.render();
}

module.exports = { frontendFixture };
