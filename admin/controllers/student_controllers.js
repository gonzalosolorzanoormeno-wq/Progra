export function home(req, res) {
  return res.render('student/home', {
    title: 'Trabajos de Fin de Carrera - Estudiante',
  });
}
