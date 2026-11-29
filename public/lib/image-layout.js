// Responsive content images retain the complete source image unless cropping is explicitly chosen.
export const imageFits=['auto','contain','cover'];
export function imageAttributes(owner){const fit=imageFits.includes(owner.imageFit)?owner.imageFit:'auto';const w=owner.imageWidth,h=owner.imageHeight;const dimensions=Number.isInteger(w)&&w>0&&w<=20000&&Number.isInteger(h)&&h>0&&h<=20000?` width="${w}" height="${h}"`:'';return `class="content-image" data-image-fit="${fit}"${dimensions}`;}
export function assignImage(owner,asset){owner.image=asset.url;owner.alt=asset.alt||asset.name||'Image';owner.imageFit='auto';if(Number.isInteger(asset.width)&&asset.width>0&&Number.isInteger(asset.height)&&asset.height>0){owner.imageWidth=asset.width;owner.imageHeight=asset.height;}else{delete owner.imageWidth;delete owner.imageHeight;}return owner;}
export const naturalImageCss=`
/* Intrinsic proportions override legacy fixed image heights, including on phones. */
main .card[hidden]{display:none!important}
main .content-image{display:block;max-width:100%;height:auto!important;max-height:none!important;aspect-ratio:auto;object-fit:contain!important;object-position:center!important}
main .content-image[data-image-fit="cover"]{aspect-ratio:4/3;object-fit:cover!important}
main .section-image{min-width:0;align-self:start}main .photo-gallery{align-items:start}
main .section:has(.content-image){overflow:visible}
`;
