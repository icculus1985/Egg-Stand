export type CategoryMeta = {
  label: string
  icon: string
  badgeClass: string
}

const CATEGORY_MAP: Record<string, CategoryMeta> = {
  eggs: {
    label: 'Eggs',
    icon: '🥚',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200/80',
  },
  baked_goods: {
    label: 'Baked Goods',
    icon: '🍞',
    badgeClass: 'bg-orange-50 text-orange-900 border-orange-200/80',
  },
  produce: {
    label: 'Produce',
    icon: '🥬',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-200/80',
  },
  meat: {
    label: 'Meat',
    icon: '🥩',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-200/80',
  },
  honey: {
    label: 'Honey',
    icon: '🍯',
    badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-200/80',
  },
  pantry: {
    label: 'Pantry Goods',
    icon: '🫙',
    badgeClass: 'bg-teal-50 text-teal-900 border-teal-200/80',
  },
}

export function getCategoryMeta(category?: string | null): CategoryMeta {
  if (category && CATEGORY_MAP[category]) {
    return CATEGORY_MAP[category]
  }
  return {
    label: category ? category.replace('_', ' ') : 'Farm Goods',
    icon: '🌾',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
  }
}
