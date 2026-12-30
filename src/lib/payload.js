// Unchanged links are left out of a PUT, so the API keeps them exactly as they are.
export const sameIds = (a, b) => a.length === b.length && a.every((id) => b.includes(id))

export const teacherPayload = ({ fullName, phone, picked, initialIds }) => {
  const ids = Object.keys(picked).map(Number)
  return {
  fullName: fullName.trim(),
  phone: phone.trim(),
  ...(!(initialIds && sameIds(ids, initialIds)) && { gradeSubjectIds: ids }),
  }
}
