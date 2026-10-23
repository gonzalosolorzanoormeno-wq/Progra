const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { transformSync } = require('esbuild')

// Ejecuta las funciones reales de los Context con hooks y almacenamiento
// controlados. No sustituye las pruebas de interacción en el navegador.
function compile(file, modules, globals = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
  const { code } = transformSync(source, { loader: file.endsWith('.jsx') ? 'jsx' : 'js', format: 'cjs', jsx: 'transform', jsxFactory: 'testJsx' })
  const module = { exports: {} }
  vm.runInNewContext(code, { module, exports: module.exports, require(name) {
    if (!(name in modules)) throw new Error(`Dependencia de prueba no configurada: ${name}`)
    return modules[name]
  }, URL, Date, console, testJsx: (type, props) => props.value, ...globals }, { filename: file })
  return module.exports
}

const validation = compile('src/helpers/validation.js', {})
const helpers = compile('src/helpers/tfc.js', {})
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/data.json'), 'utf8'))

function storage() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key), clear: () => values.clear() }
}

function fixture() {
  const data = JSON.parse(JSON.stringify(seed))
  data.finalProjects = data.final_projects
  data.projectMembers = data.project_members
  data.researchLines = data.research_lines
  data.advisorRequests = data.advisor_requests
  data.deliveryPlans = data.delivery_plans
  data.deliveryPlanTemplates = data.delivery_plan_templates
  data.advanceReviews = data.advance_reviews
  data.advanceComments = data.advance_comments
  data.academicDegrees = data.academic_degrees
  for (const key of Object.keys(data)) {
    if (Array.isArray(data[key])) data[`set${key[0].toUpperCase()}${key.slice(1)}`] = value => { data[key] = typeof value === 'function' ? value(data[key]) : value }
  }
  const local = storage()
  const session = storage()
  let sessionState = null
  const react = { createContext: () => ({ Provider: {} }), useContext: () => {}, useMemo: fn => fn(), useState: initial => [typeof initial === 'function' ? initial() : initial, value => { sessionState = value }] }
  const jsx = { jsx: (type, props) => props.value, jsxs: (type, props) => props.value }
  const common = { react, 'react/jsx-runtime': jsx, '../helpers/tfc': helpers, '../helpers/validation': validation, './DataContext': { useData: () => data }, '../hooks/useSavedState': {
    readStorage: (key, fallback) => JSON.parse(local.getItem(key)) || sessionState || fallback,
    saveStorage: (key, value) => local.setItem(key, JSON.stringify(value)),
    removeStorage: key => local.removeItem(key), clearTfcStorage: () => { local.clear(); session.clear() },
  } }
  const context = {
    data, local, session,
    as(userId) { sessionState = userId ? { user_id: userId } : null; local.clear(); session.clear(); return context },
    auth() { return compile('src/context/AuthContext.jsx', common, { sessionStorage: session, window: { location: {} } }).AuthProvider({}) },
    projects() { return compile('src/context/ProjectContext.jsx', { ...common, './AuthContext': { useAuth: () => context.auth() } }).ProjectProvider({}) },
    advisors() { return compile('src/context/AdvisorContext.jsx', { ...common, './AuthContext': { useAuth: () => context.auth() }, './ProjectContext': { useProjects: () => context.projects() } }).AdvisorProvider({}) },
    deliverables() { return compile('src/context/DeliverableContext.jsx', { ...common, './AuthContext': { useAuth: () => context.auth() } }).DeliverableProvider({}) },
    reviews() { return compile('src/context/ReviewContext.jsx', { ...common, './AuthContext': { useAuth: () => context.auth() }, './AdvisorContext': { useAdvisors: () => context.advisors() }, './DeliverableContext': { useDeliverables: () => context.deliverables() } }).ReviewProvider({}) },
  }
  return context
}

module.exports = { fixture, validation }
