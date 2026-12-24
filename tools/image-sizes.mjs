export const screenWidths = [640,960]
export const portraitWidths = [560,840]
export const sized = (name,width) => name.replace(/\.webp$/,`-${width}.webp`)
export const srcset = (path,widths,full) => [...widths.map(width=>`${sized(path,width)} ${width}w`),`${path} ${full}w`].join(', ')
