// Las peleas que se graban: contra quién, con quién, a qué hora y con qué semilla (sale siempre la misma).
import type { Spec } from './pelea';

// (Una por línea se lee mejor: es una tabla.)
// prettier-ignore
export const SPECS: Record<string, Spec> = {
  dragona: { pelea: { kind: 'jefe', boss: 'dragona', vez: 1 }, seed: 't1', hora: 22, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'mandoble_de_hierronegro', ataque: 'golpe_brutal', ataque2: 'escudazo' },
    { cls: 'picaro', lvl: 15, leyenda: 'la_ultima_palabra', ataque: 'danza', ataque2: 'punalada' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_de_ceniza', ataque: 'bola', ataque2: 'rayo' },
    { cls: 'explorador', lvl: 15, leyenda: 'arco_de_la_luna_vieja', ataque: 'lluvia', ataque2: 'flecha_fuego' },
  ] },
  reina: { pelea: { kind: 'jefe', boss: 'reina', vez: 1 }, seed: 't1', hora: 0.5, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'hacha_de_guerra_runica', ataque: 'tajo', ataque2: 'golpe_brutal' },
    { cls: 'clerigo', lvl: 15, leyenda: 'amen', ataque: 'luz_sagrada', ataque2: 'castigo' },
    { cls: 'mago', lvl: 15, leyenda: 'varita_de_la_abuela_tormenta', ataque: 'rayo', ataque2: 'bola' },
    { cls: 'explorador', lvl: 15, leyenda: 'arco_de_los_dos_vientos', ataque: 'disparo_apuntado', ataque2: 'lluvia' },
  ] },
  sierpe: { pelea: { kind: 'jefe', boss: 'sierpe', vez: 1 }, seed: 't1', hora: 21, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'partecumbres', ataque: 'golpe_brutal', ataque2: 'tajo' },
    { cls: 'picaro', lvl: 15, leyenda: 'colmillo_de_vibora', ataque: 'cuchillo', ataque2: 'danza' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_del_primer_invierno', ataque: 'escarcha', ataque2: 'bola' },
    { cls: 'explorador', lvl: 15, leyenda: 'arco_de_la_luna_vieja', ataque: 'flecha_fuego', ataque2: 'lluvia' },
  ] },
  jabali: { pelea: { kind: 'jefe', boss: 'jabali', vez: 1 }, seed: 't1', hora: 19.4, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'hoja_de_vadoverde', ataque: 'escudazo', ataque2: 'golpe_brutal' },
    { cls: 'clerigo', lvl: 15, leyenda: 'la_penitente', ataque: 'lanza_luz', ataque2: 'luz_sagrada' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_del_primer_invierno', ataque: 'escarcha', ataque2: 'rayo' },
    { cls: 'picaro', lvl: 15, leyenda: 'la_ultima_palabra', ataque: 'danza', ataque2: 'desgarro' as never },
  ] },
  ahogado: { pelea: { kind: 'jefe', boss: 'ahogado', vez: 1 }, seed: 't1', hora: 23, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'hacha_de_guerra_runica', ataque: 'tajo', ataque2: 'golpe_brutal' },
    { cls: 'clerigo', lvl: 15, leyenda: 'amen', ataque: 'luz_sagrada', ataque2: 'levantar' },
    { cls: 'mago', lvl: 15, leyenda: 'varita_de_la_abuela_tormenta', ataque: 'rayo', ataque2: 'bola' },
    { cls: 'explorador', lvl: 15, leyenda: 'arco_de_los_dos_vientos', ataque: 'lluvia', ataque2: 'disparo_apuntado' },
  ] },
  bestia: { pelea: { kind: 'jefe', boss: 'bestia', vez: 1 }, seed: 't1', hora: 22, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'mandoble_de_hierronegro', ataque: 'golpe_brutal', ataque2: 'escudazo' },
    { cls: 'picaro', lvl: 15, leyenda: 'la_ultima_palabra', ataque: 'punalada', ataque2: 'danza' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_de_ceniza', ataque: 'bola', ataque2: 'rayo' },
    { cls: 'clerigo', lvl: 15, leyenda: 'amen', ataque: 'castigo', ataque2: 'luz_sagrada' },
  ] },
  archivero: { pelea: { kind: 'jefe', boss: 'archivero' }, seed: 't1', hora: 0, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'mandoble_de_hierronegro', ataque: 'golpe_brutal', ataque2: 'escudazo' },
    { cls: 'picaro', lvl: 15, leyenda: 'la_ultima_palabra', ataque: 'punalada', ataque2: 'danza' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_de_ceniza', ataque: 'bola', ataque2: 'rayo' },
    { cls: 'clerigo', lvl: 15, leyenda: 'amen', ataque: 'castigo', ataque2: 'luz_sagrada' },
  ] },
  nieves: { pelea: { kind: 'expedicion', heading: 'sierra', foe: 1, guardian: true, dist: 12 }, seed: 't1', hora: 7.6, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'partecumbres', ataque: 'golpe_brutal', ataque2: 'tajo' },
    { cls: 'clerigo', lvl: 15, leyenda: 'amen', ataque: 'lanza_luz', ataque2: 'luz_sagrada' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_de_ceniza', ataque: 'bola', ataque2: 'rayo' },
    { cls: 'explorador', lvl: 15, leyenda: 'arco_de_la_luna_vieja', ataque: 'flecha_fuego', ataque2: 'lluvia' },
  ] },
  golem: { pelea: { kind: 'expedicion', heading: 'ruinas', foe: 2, guardian: true, dist: 12 }, seed: 't1', hora: 18.7, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'mandoble_de_hierronegro', ataque: 'golpe_brutal', ataque2: 'escudazo' },
    { cls: 'picaro', lvl: 15, leyenda: 'la_ultima_palabra', ataque: 'danza', ataque2: 'punalada' },
    { cls: 'mago', lvl: 15, leyenda: 'varita_de_la_abuela_tormenta', ataque: 'rayo', ataque2: 'bola' },
    { cls: 'clerigo', lvl: 15, leyenda: 'la_penitente', ataque: 'castigo', ataque2: 'lanza_luz' },
  ] },
  ceniza: { pelea: { kind: 'expedicion', heading: 'ruinas', foe: 0, guardian: true, dist: 12 }, seed: 't1', hora: 18.9, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'hacha_de_guerra_runica', ataque: 'tajo', ataque2: 'golpe_brutal' },
    { cls: 'picaro', lvl: 15, leyenda: 'colmillo_de_vibora', ataque: 'danza', ataque2: 'cuchillo' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_del_primer_invierno', ataque: 'escarcha', ataque2: 'rayo' },
    { cls: 'explorador', lvl: 15, leyenda: 'arco_de_los_dos_vientos', ataque: 'lluvia', ataque2: 'disparo_apuntado' },
  ] },
  trol: { pelea: { kind: 'expedicion', heading: 'bosque', foe: 4, dist: 12 }, seed: 't1', hora: 18.4, mano: [
    { cls: 'guerrero', lvl: 15, leyenda: 'hoja_de_vadoverde', ataque: 'golpe_brutal', ataque2: 'tajo' },
    { cls: 'picaro', lvl: 15, leyenda: 'la_ultima_palabra', ataque: 'danza', ataque2: 'punalada' },
    { cls: 'mago', lvl: 15, leyenda: 'baculo_de_ceniza', ataque: 'bola', ataque2: 'rayo' },
    { cls: 'explorador', lvl: 15, leyenda: 'arco_de_la_luna_vieja', ataque: 'flecha_fuego', ataque2: 'lluvia' },
  ] },
};
