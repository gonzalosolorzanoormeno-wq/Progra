import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import FieldError from '../../components/FieldError'
import { validEmail } from '../../helpers/validation'

export default function Recuperar() {
  const { recoverPassword } = useAuth()
  const [step, setStep] = useState(1)
  const [sent, setSent] = useState(false)
  const [complete, setComplete] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  function send(event) {
    event.preventDefault()
    if (!validEmail(email)) { setErrors({ email: 'Ingresa un correo válido.' }); return }
    const result = recoverPassword(email)
    if (!result.ok) { setErrors({ email: result.message }); return }
    setErrors({}); setSent(true); setStep(2)
  }
  function save(event) {
    event.preventDefault()
    const fields = {}
    if (password.length < 8) fields.password = 'Usa al menos ocho caracteres.'
    if (password !== confirm) fields.confirm = 'Las contraseñas no coinciden.'
    setErrors(fields)
    if (Object.keys(fields).length) return
    const result = recoverPassword(email, password)
    if (!result.ok) { setErrors({ password: result.message }); return }
    setComplete(true)
  }
  return <section className="auth-page recover"><div className="auth-intro"><div className="tfc-eyebrow">{complete ? 'Recuperación completada' : `Paso ${step} de 3`}</div><h1>Recuperar contraseña</h1><p>En esta demostración el enlace se simula en pantalla.</p></div><div className="auth-card">
    {step === 1 && <form onSubmit={send} noValidate><h2>Ingresa tu correo</h2><label>Correo institucional<input value={email} onChange={event => setEmail(event.target.value)} /><FieldError error={errors.email} /></label><button className="tfc-btn primary block">Enviar enlace</button></form>}
    {step === 2 && sent && <><div className="result-icon small">✓</div><h2>Enlace enviado</h2><p>Continúa con el enlace simulado para crear tu nueva contraseña.</p><button className="tfc-btn primary block" onClick={() => setStep(3)}>Abrir enlace de recuperación</button></>}
    {step === 3 && !complete && <form onSubmit={save}><h2>Crea tu nueva contraseña</h2><label>Nueva contraseña<input type="password" value={password} onChange={event => setPassword(event.target.value)} /><FieldError error={errors.password} /></label><label>Confirmar contraseña<input type="password" value={confirm} onChange={event => setConfirm(event.target.value)} /><FieldError error={errors.confirm} /></label><button className="tfc-btn primary block">Guardar contraseña</button></form>}
    {complete && <><div className="result-icon small">✓</div><h2>Contraseña actualizada</h2><a className="tfc-btn primary block" href="/login">Volver a iniciar sesión</a></>}
  </div></section>
}
