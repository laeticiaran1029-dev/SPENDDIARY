import assert from 'node:assert/strict'
import {
  objectif, reste, resteARepartir, iso, semaine,
  objectifHebdomadaire, epargneReelleSemaine,
  lendemain, verifierRepartition, epargneParDefaut,verifierDepense,
} from '../src/services/calculs.js'
let n = 0
const test = (nom, f) => { f(); n++; console.log('OK  ', nom) }

test('objectif = 10 %', () => {
  assert.equal(objectif(50000), 5000)
  assert.equal(objectif(33333), 3333)
  assert.equal(objectif(12345), 1235)
})
test('objectif refuse un montant invalide', () => {
  assert.throws(() => objectif(-1), RangeError)
  assert.throws(() => objectif(1.5), TypeError)
})
test('reste = budget + report reçu - dépenses', () => {
  assert.equal(reste({ montant: 50000 }, 32000), 18000)
  assert.equal(reste({ montant: 50000, report_recu: 3000 }, 32000), 21000)
})
test('reste refuse un budget absent ou nul', () => {
  assert.throws(() => reste(null, 0), TypeError)
  assert.throws(() => reste({ montant: 0 }, 0), RangeError)
})
test('reste à répartir', () => {
  const b = { montant: 50000, report_recu: 0, report_envoye: 5000 }
  assert.equal(resteARepartir(b, 32000, 3000), 10000)
  assert.equal(resteARepartir({ montant: 50000 }, 32000, 0), 18000)
})
test('iso reste en date locale', () => {
  assert.equal(iso(new Date(2026, 11, 1)), '2026-12-01')
  assert.equal(iso(new Date(2026, 0, 5)), '2026-01-05')
})
test('semaine du lundi au dimanche', () => {
  const lundi = { lundi: '2026-11-30', dimanche: '2026-12-06' }
  assert.deepEqual(semaine('2026-11-30'), lundi)
  assert.deepEqual(semaine('2026-12-02'), lundi)
  assert.deepEqual(semaine('2026-12-06'), lundi)
  assert.deepEqual(semaine('2026-12-07'), { lundi: '2026-12-07', dimanche: '2026-12-13' })
})
test('objectif hebdomadaire', () => {
  assert.equal(objectifHebdomadaire([{ montant: 50000 }, { montant: 20000 }]), 7000)
  assert.equal(objectifHebdomadaire([]), 0)
})
test('épargne réelle de la semaine', () => {
  const liste = [
    { montant: 1000, date_epargne: '2026-11-29' },
    { montant: 2000, date_epargne: '2026-11-30' },
    { montant: 3000, date_epargne: '2026-12-06' },
    { montant: 4000, date_epargne: '2026-12-07' },
  ]
  assert.equal(epargneReelleSemaine(liste, '2026-11-30', '2026-12-06'), 5000)
  assert.equal(epargneReelleSemaine([], '2026-11-30', '2026-12-06'), 0)
})
test('lendemain', () => {
  assert.equal(lendemain('2026-12-31'), '2027-01-01')
  assert.equal(lendemain('2028-02-28'), '2028-02-29')
  assert.equal(lendemain('2026-02-28'), '2026-03-01')
})
test('répartition acceptée', () => {
  assert.doesNotThrow(() => verifierRepartition(42000, 5000, 3000))
  assert.doesNotThrow(() => verifierRepartition(8000, 5000, 3000))
})
test('répartition refusée', () => {
  assert.throws(() => verifierRepartition(8000, 5000, 3001), /dépasse le reste à répartir \(8000 Ar\)/)
  assert.throws(() => verifierRepartition(8000, -1, 0), RangeError)
  assert.throws(() => verifierRepartition(8000, 0, 0), /Indiquez/)
  assert.throws(() => verifierRepartition(8000, 1.5, 0), TypeError)
})
test('objectif hebdomadaire ignore un jour sans budget', () => {
  assert.equal(objectifHebdomadaire([{ montant: 50000 }, { report_recu: 3000 }]), 5000)
})
test('épargne par défaut = reste - report', () => {
  assert.equal(epargneParDefaut(10000, 4000), 6000)
  assert.equal(epargneParDefaut(10000, 12000), 0)
  assert.equal(epargneParDefaut(10000, ''), 10000)
  assert.equal(epargneParDefaut(10000, '2500'), 7500)
})
test('dépense limitée au reste', () => {
  assert.doesNotThrow(() => verifierDepense(1000, 1000))
  assert.doesNotThrow(() => verifierDepense(1000, 1))
  assert.throws(() => verifierDepense(1000, 1001), /dépasse le reste disponible \(1000 Ar\)/)
  assert.throws(() => verifierDepense(-500, 1), /\(0 Ar\)/)
  assert.throws(() => verifierDepense(1000, 0), RangeError)
  assert.throws(() => verifierDepense(1000, 1.5), TypeError)
})
console.log(`\n${n} groupes de tests réussis`)