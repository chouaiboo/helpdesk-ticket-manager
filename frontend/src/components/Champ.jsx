import { useId } from 'react'

/** Champ de formulaire avec son label et son erreur. "as" : input, select ou textarea. */
export default function Champ({ label, erreur, as: Element = 'input', ...props }) {
  const id = useId()
  return (
    <div className="champ">
      <label htmlFor={id}>{label}</label>
      <Element
        id={id}
        aria-invalid={Boolean(erreur)}
        aria-describedby={erreur ? `${id}-erreur` : undefined}
        {...props}
      />
      {erreur && (
        <p id={`${id}-erreur`} className="champ-erreur">
          {erreur}
        </p>
      )}
    </div>
  )
}
