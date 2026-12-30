// The backup is a lower resolution encoding of the very same material.
// The separate directory and key avoid repeating the failed primary URL.
export const textures={
 flags:'colours.png',sky:'dusk.webp',morning:'morning.webp',cloud:'cloud.webp',
 hull:'hull.webp',deck:'deck.webp',ironN:'iron-normal.webp',deckN:'deck-normal.webp',
 waves:'breakers.png',noise:'turbulence.webp'
}
export const backup=key=>'spares/'+key+'.webp'
