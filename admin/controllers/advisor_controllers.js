export function home(req, res) {
  return res.render('advisor/home', {
    title: 'Trabajos de Fin de Carrera - Asesor',
  });
}
