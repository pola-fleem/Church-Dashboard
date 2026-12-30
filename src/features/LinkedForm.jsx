import { useEffect, useState } from 'react'
import FormModal from '../components/FormModal'
import { api } from '../lib/api'
import { sameIds } from '../lib/payload'

// Shared by years and subjects: each one is a name plus checkboxes of the other.
export default function LinkedForm({ config, id, onClose, onSaved }) {
  const { path, other, linksKey, idsKey, itemId, itemName, sortable, title } = config
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      if (id) {
        const data = await api.get(`${path}/${id}/${other}`)
        const options = data[linksKey].map((l) => ({ id: l[itemId], name: l[itemName] }))
        const ids = data[linksKey].filter((l) => l.isAssigned).map((l) => l[itemId])
        setForm({ name: data.name, sortOrder: data.sortOrder ?? 0, options, ids, initialIds: ids })
      } else {
        const items = await api.getAll(other)
        setForm({ name: '', sortOrder: 0, options: items, ids: [] })
      }
    }
    load().catch((e) => setError(e.message))
  }, [id, path, other, linksKey, itemId, itemName])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const submit = () =>
    api.save(path, id, {
      name: form.name.trim(),
      ...(sortable && { sortOrder: Number(form.sortOrder) }),
      ...(!(id && sameIds(form.ids, form.initialIds)) && { [idsKey]: form.ids }),
    })

  return (
    <FormModal title={title} ready={!!form} error={error} onSubmit={submit} onSaved={onSaved} onClose={onClose}>
      {form && (
        <>
          <input className="input" autoFocus required aria-label="الاسم" maxLength={100} placeholder="الاسم" value={form.name}
            onChange={(e) => set({ name: e.target.value })} />
          {sortable && (
            <label className="flex flex-col gap-2 text-sm">الترتيب
              <input className="input" type="number" min={0} max={1000} value={form.sortOrder}
                onChange={(e) => set({ sortOrder: e.target.value })} />
            </label>
          )}
          <fieldset className="grid grid-cols-2 gap-2 text-sm">
            {form.options.map((o) => (
              <label key={o.id} className="choice">
                <input type="checkbox" checked={form.ids.includes(o.id)}
                  onChange={(e) => set({ ids: e.target.checked ? [...form.ids, o.id] : form.ids.filter((x) => x !== o.id) })} />{o.name}
              </label>
            ))}
          </fieldset>
        </>
      )}
    </FormModal>
  )
}
