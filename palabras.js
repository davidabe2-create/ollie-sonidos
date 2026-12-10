// Palabras de cada misión (las mismas que el "Echo game" de Ollie) y una pista en español
// para cuando no sale bien. La pista dice cómo suena, escrito "a la española", y el truco.
// Truco de la h inglesa: es aire suave, como cuando empañas un cristal; no es la j española.

const MISIONES = [
  {
    n: 0, titulo: "Prueba de papá", solo_papa: true,
    palabras: [
      ["nice", "Suena «nais». La e del final no se dice."],
      ["school", "Suena «skuul». Sin «e» delante: empieza directamente por la s."],
      ["three", "Suena «zrii». La th con la lengua entre los dientes, y la i larga."],
      ["house", "Suena «haus». La h es aire suave, no es una j."],
      ["sheep", "Suena «shiip». La sh como cuando mandas callar, y la i muy larga."],
    ],
  },
  {
    n: 1, titulo: "Hello, Ollie!",
    palabras: [
      ["hello", "Suena «helou». La h es aire suave, no es una j."],
      ["name", "Suena «neim». La e del final no se dice."],
      ["nice", "Suena «nais». La e del final no se dice."],
      ["years", "Suena «yíers». Empieza como la y de «yo» y se oye la s del final."],
      ["three", "Suena «zrii». La th con la lengua entre los dientes, y la i larga."],
      ["please", "Suena «pliiz». La i larga y la z final zumbando como una abeja."],
    ],
  },
  {
    n: 2, titulo: "Plushie families",
    palabras: [
      ["mother", "Suena «máza». La th suave con la lengua entre los dientes, y la o suena como una a."],
      ["father", "Suena «fáaza». La a larga y la th suave con la lengua entre los dientes."],
      ["brother", "Suena «bráza». La o suena como una a y la th suave con la lengua entre los dientes."],
      ["son", "Suena «san». La o suena casi como una a."],
      ["eighteen", "Suena «eitíin». La fuerza va al final, con la i larga."],
      ["seventy", "Suena «séventi». La v con los dientes de arriba tocando el labio de abajo."],
    ],
  },
  {
    n: 3, titulo: "Guess the plushie!",
    palabras: [
      ["eyes", "Suena «ais». No digas «e-yes»: es una sola sílaba."],
      ["mouth", "Suena «mauz». Al final, la th con la lengua entre los dientes."],
      ["white", "Suena «uait». La h no se dice y la t del final se oye."],
      ["hair", "Suena «heer». La h es aire suave, no es una j."],
      ["belly", "Suena «béli». Una sola l."],
      ["big", "Suena «big». La i corta y que se oiga la g del final."],
    ],
  },
  {
    n: 4, titulo: "Breakfast, lunch and dinner",
    palabras: [
      ["breakfast", "Suena «brékfast». La ea suena como una e corta."],
      ["juice", "Suena «yuus», con la y fuerte, casi «chuus». La e del final no se dice."],
      ["eat", "Suena «iit». Una i larga."],
      ["like", "Suena «laik». La e del final no se dice."],
      ["cheese", "Suena «chiiz». La i larga y la z final zumbando."],
      ["water", "Suena «uóta». La r del final casi no se oye."],
    ],
  },
  {
    n: 5, titulo: "Superpowers",
    palabras: [
      ["magic", "Suena «máyik». La g suena como una y fuerte."],
      ["swim", "Suena «suim». Sin «e» delante: empieza directamente por la s."],
      ["fly", "Suena «flai». La y suena «ai»."],
      ["can", "Suena «kan», con una a abierta, casi como una e."],
      ["can't", "Suena «kaant». La a larga y que se oiga la t del final."],
      ["roar", "Suena «roo». La r inglesa es suave, sin vibrar."],
    ],
  },
  {
    n: 6, titulo: "A sleepy day",
    palabras: [
      ["wake up", "Suena «ueik ap». La e de wake no se dice."],
      ["eight", "Suena «eit». La gh no suena."],
      ["o'clock", "Suena «oklók». La fuerza al final."],
      ["sleep", "Suena «sliip». Sin «e» delante y con la i larga."],
      ["sloth", "Suena «slouz». Sin «e» delante y la th con la lengua entre los dientes."],
      ["lion", "Suena «láion»."],
      ["lazy", "Suena «léizi». La z zumbando."],
    ],
  },
  {
    n: 7, titulo: "The big football match",
    palabras: [
      ["ball", "Suena «bool». Una o larga."],
      ["goal", "Suena «goul»."],
      ["team", "Suena «tiim». La ea suena como una i larga."],
      ["shoot", "Suena «shuut». La sh como cuando mandas callar, y la u larga."],
      ["player", "Suena «pléia»."],
      ["match", "Suena «mach». La a abierta, casi como una e."],
    ],
  },
  {
    n: 8, titulo: "The lost plushie",
    palabras: [
      ["where", "Suena «uéa». La h no se dice."],
      ["under", "Suena «ánda»."],
      ["behind", "Suena «bihaind». La h es aire suave."],
      ["house", "Suena «haus». La h es aire suave, no es una j."],
      ["room", "Suena «ruum». La u larga."],
      ["bed", "Suena «bed». Que se oiga la d del final."],
    ],
  },
];
