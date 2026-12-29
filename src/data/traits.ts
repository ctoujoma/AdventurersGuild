import type { Sex } from '../art/heroes/look';
import type { Trait, TraitId } from '../core/party';
import { FICHA } from '../core/ficha';
import { isBeta } from '../core/motor/beta';
import { has, numero, t, tr } from '../textos';

type Info = { m: string; f: string; tone: 'pos' | 'neg' | 'mix'; desc: string };

const nuevo = (id: TraitId, tone: Info['tone']): Info => ({
  m: t(`rasgos.rasgos.${id}.m`),
  f: t(`rasgos.rasgos.${id}.f`),
  tone,
  desc: t(`rasgos.rasgos.${id}.desc`),
});

/** Nombre, tono y descripción de cada rasgo, para mostrarlo en la interfaz. */
export const TRAIT_INFO: Record<TraitId, Info> = {
  valiente: {
    m: t('rasgos.rasgos.valiente.m'),
    f: t('rasgos.rasgos.valiente.f'),
    tone: 'pos',
    desc: t('rasgos.rasgos.valiente.desc'),
  },
  cobarde: {
    m: t('rasgos.rasgos.cobarde.m'),
    f: t('rasgos.rasgos.cobarde.f'),
    tone: 'mix',
    desc: t('rasgos.rasgos.cobarde.desc'),
  },
  codicioso: {
    m: t('rasgos.rasgos.codicioso.m'),
    f: t('rasgos.rasgos.codicioso.f'),
    tone: 'mix',
    desc: t('rasgos.rasgos.codicioso.desc'),
  },
  afortunado: {
    m: t('rasgos.rasgos.afortunado.m'),
    f: t('rasgos.rasgos.afortunado.f'),
    tone: 'pos',
    desc: t('rasgos.rasgos.afortunado.desc'),
  },
  gafe: {
    m: t('rasgos.rasgos.gafe.m'),
    f: t('rasgos.rasgos.gafe.f'),
    tone: 'neg',
    desc: t('rasgos.rasgos.gafe.desc'),
  },
  bebedor: {
    m: t('rasgos.rasgos.bebedor.m'),
    f: t('rasgos.rasgos.bebedor.f'),
    tone: 'neg',
    desc: t('rasgos.rasgos.bebedor.desc'),
  },
  leal: {
    m: t('rasgos.rasgos.leal.m'),
    f: t('rasgos.rasgos.leal.f'),
    tone: 'pos',
    desc: t('rasgos.rasgos.leal.desc'),
  },
  arrogante: {
    m: t('rasgos.rasgos.arrogante.m'),
    f: t('rasgos.rasgos.arrogante.f'),
    tone: 'mix',
    desc: t('rasgos.rasgos.arrogante.desc'),
  },
  supersticioso: {
    m: t('rasgos.rasgos.supersticioso.m'),
    f: t('rasgos.rasgos.supersticioso.f'),
    tone: 'neg',
    desc: t('rasgos.rasgos.supersticioso.desc'),
  },
  tuerto: {
    m: t('rasgos.rasgos.tuerto.m'),
    f: t('rasgos.rasgos.tuerto.f'),
    tone: 'mix',
    desc: t('rasgos.rasgos.tuerto.desc'),
  },
  cojo: {
    m: t('rasgos.rasgos.cojo.m'),
    f: t('rasgos.rasgos.cojo.f'),
    tone: 'neg',
    desc: t('rasgos.rasgos.cojo.desc'),
  },
  curtido: {
    m: t('rasgos.rasgos.curtido.m'),
    f: t('rasgos.rasgos.curtido.f'),
    tone: 'pos',
    desc: t('rasgos.rasgos.curtido.desc'),
  },
  cortado: {
    m: t('rasgos.rasgos.cortado.m'),
    f: t('rasgos.rasgos.cortado.f'),
    tone: 'mix',
    desc: t('rasgos.rasgos.cortado.desc'),
  },
  velo: {
    m: t('rasgos.rasgos.velo.m'),
    f: t('rasgos.rasgos.velo.f'),
    tone: 'mix',
    desc: t('rasgos.rasgos.velo.desc'),
  },
  // Los de Beta (`docs/rasgos.md`): sus textos, `nuevo`.
  paciente: nuevo('paciente', 'pos'),
  protector: nuevo('protector', 'pos'),
  rencoroso: nuevo('rencoroso', 'pos'),
  herrero: nuevo('herrero', 'pos'),
  testarudo: nuevo('testarudo', 'mix'),
  corpulento: nuevo('corpulento', 'mix'),
  piadoso: nuevo('piadoso', 'pos'),
  calculador: nuevo('calculador', 'pos'),
  remolon: nuevo('remolon', 'neg'),
  manazas: nuevo('manazas', 'neg'),
  asmatico: nuevo('asmatico', 'neg'),
  enfermizo: nuevo('enfermizo', 'neg'),
  aletargado: nuevo('aletargado', 'neg'),
  quejica: nuevo('quejica', 'neg'),
  impulsivo: nuevo('impulsivo', 'mix'),
  solitario: nuevo('solitario', 'mix'),
  fanfarron: nuevo('fanfarron', 'mix'),
  sanguinario: nuevo('sanguinario', 'mix'),
  menudo: nuevo('menudo', 'mix'),
  zurdo: nuevo('zurdo', 'mix'),
  duro_oido: nuevo('duro_oido', 'mix'),
  vista_cansada: nuevo('vista_cansada', 'mix'),
  perfeccionista: nuevo('perfeccionista', 'mix'),
  temerario: nuevo('temerario', 'mix'),
  compasivo: nuevo('compasivo', 'mix'),
  piromano: nuevo('piromano', 'mix'),
  envidioso: nuevo('envidioso', 'mix'),
  matagigantes: nuevo('matagigantes', 'pos'),
  superviviente: nuevo('superviviente', 'pos'),
  hermano: nuevo('hermano', 'pos'),
  defensor: nuevo('defensor', 'pos'),
  domador: nuevo('domador', 'pos'),
  cripta: nuevo('cripta', 'mix'),
  quemado: nuevo('quemado', 'mix'),
  mordido: nuevo('mordido', 'mix'),
  pesadillas: nuevo('pesadillas', 'neg'),
};

/**
 * Lo que hace un rasgo, en una frase. Con Beta, la que vale en todas partes (U3, U8: también en la
 * pelea, con las cifras de la ficha); sin Beta, la de siempre.
 */
export function traitDesc(id: TraitId): string {
  if (!isBeta() || !has(`rasgos.rasgos.${id}.beta`)) return TRAIT_INFO[id].desc;
  return t(`rasgos.rasgos.${id}.beta`, {
    golpe: numero(2 * FICHA.tabla.Combate),
    golpe1: numero(FICHA.tabla.Combate),
    vida: numero(2 * FICHA.tabla.Supervivencia),
    mente: numero(200 * FICHA.tabla.Arcano),
    fallo: numero(100 * FICHA.gafe),
  });
}

export const HIDDEN_TRAIT_HINT = t('rasgos.pista_oculto');

export function traitLabel(x: Trait, sex: Sex): string {
  if (x.hidden) return tr('rasgos.oculto');
  const rasgo = TRAIT_INFO[x.id][sex];
  // El hermano de armas dice de quién.
  return x.id === 'hermano' && x.de
    ? t('rasgos.gestas.de', { rasgo, nombre: x.de.name.split(' ')[0]! })
    : rasgo;
}

/** Lo que hace el rasgo de un héroe: las Pesadillas por su hermano de armas lo dicen. */
export const rasgoDesc = (x: Trait): string =>
  x.id === 'pesadillas' && x.de
    ? t('rasgos.gestas.pesadillas_de', { nombre: x.de.name.split(' ')[0]! })
    : traitDesc(x.id);
