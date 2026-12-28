export const screenWidths = [640,960,1200]
export const portraitWidths = [420,560,700,840,1120]
export const phoneWidths = [240]
export const coverWidths = [480,800]
export const sized = (name,width) => name.replace(/\.(?:webp|jpg)$/,`-${width}.webp`)
export const srcset = (path,widths,full) => [...widths.map(width=>`${sized(path,width)} ${width}w`),`${path} ${full}w`].join(', ')
