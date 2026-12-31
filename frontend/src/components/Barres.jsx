import { Link } from 'react-router'

/**
 * Graphique en barres horizontales. Chaque barre mène à la liste filtrée.
 * lignes : [{ cle, label, nombre, lien }]
 */
export default function Barres({ titre, lignes }) {
  const total = lignes.reduce((somme, ligne) => somme + ligne.nombre, 0)
  const max = Math.max(1, ...lignes.map((ligne) => ligne.nombre))

  return (
    <section>
      <h2>{titre}</h2>
      <ul className="barres">
        {lignes.map(({ cle, label, nombre, lien }) => (
          <li key={cle}>
            <Link to={lien} title={`${label} : ${nombre} sur ${total} (${total ? Math.round((100 * nombre) / total) : 0} %)`}>
              <span>{label}</span>
              <span className="piste">
                <span className="barre" style={{ width: `${(100 * nombre) / max}%` }} />
              </span>
              <strong>{nombre}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
