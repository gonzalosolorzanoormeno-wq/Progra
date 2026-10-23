import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import FieldError from '../../components/FieldError'

export default function RegistroCoordinador() {
  const { registerCoordinator } = useAuth()
  const [form, setForm] = useState({ code: '', names: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [created, setCreated] = useState(false)
  function submit(event) {
    event.preventDefault()
    if (form.password !== form.confirm) { setErrors({ confirm: 'Las contraseñas no coinciden.' }); return }
    const result = registerCoordinator(form.code, form.names, form.email, form.password)
    setErrors(result.errors || {})
    if (result.ok) setCreated(true)
  }
  if (created) return <div className="tfc-card result-card"><div className="result-icon">✓</div><h1>Cuenta registrada</h1><p>Tu invitación quedó utilizada. Ya puedes iniciar sesión.</p><a className="tfc-btn primary" href="/login">Iniciar sesión</a></div>
  return <section className="form-page public-form-page"><div className="page-title"><div><h1>Cuenta de coordinador</h1><p>Usa el código de invitación recibido.</p></div></div><form className="tfc-card large-form narrow" onSubmit={submit} noValidate>
    {[['code', 'Código de invitación', 'text'], ['names', 'Nombres y apellidos', 'text'], ['email', 'Correo institucional', 'email'], ['password', 'Contraseña', 'password'], ['confirm', 'Confirmar contraseña', 'password']].map(([name, label, type]) => <label key={name}>{label}<input type={type} value={form[name]} onChange={event => setForm({ ...form, [name]: event.target.value })} aria-invalid={Boolean(errors[name])} /><FieldError error={errors[name]} /></label>)}
    <button className="tfc-btn primary" type="submit">Crear cuenta</button>
  </form></section>
}
