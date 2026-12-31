/** Affiché tant qu'une page n'a pas ses données : attente ou erreur. */
export default function Chargement({ erreur, onReessayer }) {
  if (!erreur) return <p className="doux">Chargement…</p>
  return (
    <div role="alert">
      <p>{erreur.message}</p>
      {erreur.statut !== 404 && <button onClick={onReessayer}>Réessayer</button>}
    </div>
  )
}
