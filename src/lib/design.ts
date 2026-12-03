import type { LayoutId } from './layouts'
import type { Design } from './render'

export function freshDesign(layout: LayoutId, theme = 'coquette'): Design {
  return {
    layout,
    theme,
    customColor: '#ffc2d6',
    filter: 'none',
    mirror: false,
    caption: '',
    font: 'theme',
    showDate: true,
    date: new Date(),
    stickers: [],
    showThemeDeco: true,
    credit: false,
  }
}
