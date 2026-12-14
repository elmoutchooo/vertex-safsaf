export function visitHref(projectName: string, unitNumber: string, fr: boolean) {
 const text = fr
  ? `Bonjour ALTARYS, je souhaite organiser une visite pour le bien ${unitNumber} du projet ${projectName}. Quelles sont vos disponibilités ?`
  : `Hello ALTARYS, I would like to arrange a viewing for unit ${unitNumber} at ${projectName}. When would a visit be possible?`;
 return `https://wa.me/212649226888?text=${encodeURIComponent(text)}`;
}

export function toggleComparison(current: string[], unit: string): string[] {
 if (current.includes(unit)) return current.filter(number => number !== unit);
 return current.length < 3 ? [...current, unit] : current;
}
export function comparisonHref(projectName: string, unitNumbers: string[], fr: boolean) {
 const units = [...new Set(unitNumbers)].slice(0, 3).join(', ');
 const text = fr
  ? `Bonjour ALTARYS, pouvez-vous m’aider à choisir entre les biens ${units} du projet ${projectName} ?`
  : `Hello ALTARYS, could you help me choose between units ${units} at ${projectName}?`;
 return `https://wa.me/212649226888?text=${encodeURIComponent(text)}`;
}
