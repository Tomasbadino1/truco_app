1. Identidad visual y experiencia
   Estética: Dark mode OLED puro (#000000) con paleta cálida de pulpería tradicional argentina (madera oscura, acentos ámbar/brasa, crema para textos principales y rojo/dorado sutil para los fósforos y alertas).

Cartas: Visuales y gráficas (palo, número y diseño limpio con SVG/componentes o imágenes locales en assets/). Nunca cartas en texto plano suelto.

Comodidad en mesa:

expo-keep-awake para que la pantalla no se apague mientras jugás o anotás.

expo-haptics para vibración sutil al anotar/restar un fósforo, tirar una carta o cantar.

Reproductor de folclore argentino integrado (se agrega al final, una vez que el anotador y el juego ya anden en Expo Go).

2. Anotador de fósforos real (Nosotros vs. Ellos)
   Visualización: Fósforos dibujados (nunca un contador numérico simple). Se agrupan en cuadrados de 5 (4 palitos formando el cuadrado y el 5.º en diagonal).

Lados simétricos y funcionales: Dos columnas claras (Nosotros y Ellos) donde ambos lados pueden sumar y restar de forma independiente.

Controles: Botones claros de +1, -1 (o deshacer) y reiniciar partida (con confirmación para no borrar sin querer).

Modalidad: Selector de partida a 15 o 30 puntos, mostrando claramente la separación visual entre Malas (primeros 15) y Buenas (últimos 15).

3. Reglas del Truco argentino (motor de estados estricto)
   El motor tiene que estar separado de la UI (src/game/) y bloquear cualquier acción ilegal:

Mazo español de 40 cartas (sin 8 ni 9, y sin comodines).

Jerarquía de cartas (de mayor a menor):

1 de Espada (Ancho de espada)

1 de Basto (Ancho de basto)

7 de Espada

7 de Oro

Todos los 3

Todos los 2

1 de Copa y 1 de Oro (Anchos falsos)

Todos los 12, 11 y 10

7 de Copa y 7 de Basto (Sietes falsos)

Todos los 6, 5 y 4

Flujo de la mano (al mejor de 3 bazas):

Se reparten 3 cartas a cada jugador y se alterna quién es mano (el que empieza jugando y gana empates).

Si hay parda (empate):

Parda en 1.ª → define la 2.ª (si también empata, define la 3.ª; si empata la 3.ª, gana el mano).

Parda en 2.ª → gana el que ganó la 1.ª.

Parda en 3.ª → gana el que ganó la 1.ª.

Cantos de Envido (solo en la 1.ª baza, antes de jugar la 2.ª carta):

Envido (2 pts) → Real Envido (+3 pts) → Falta Envido.

Respuestas: Quiero o No quiero (el no quiero suma el acumulado anterior, o 1 pt si fue el primer envido).

Cálculo: 2 cartas del mismo palo suman 20 + valor1 + valor2 (las figuras 10, 11, 12 valen 0). Si no hay palo repetido, vale la carta más alta. En empate gana el mano.

Cantos de Truco (cadena estricta por turnos):

Bloqueo obligatorio: No se puede cantar Retruco ni Vale cuatro de entrada.

Orden estricto: Truco (2 pts) → solo el rival que respondió/tiene el quiero puede cantar Retruco (3 pts) → solo el otro puede cantar Vale cuatro (4 pts).

No quiero en Truco = 1 pt; en Retruco = 2 pts; en Vale cuatro = 3 pts.

Al mazo: Se puede ir al mazo en cualquier momento de la mano (entrega los puntos correspondientes según lo cantado; si era la 1.ª baza sin envido cantado, suma 1 pt del envido no jugado).

4. Bot offline (1 vs. 1)
   Tiene que funcionar de verdad y respetar exactamente las mismas reglas que el usuario (no puede hacer trampa ni romper el turno).

Decisiones mínimas del MVP:

Juega siempre cartas legales de su mano.

Calcula su envido real y decide quiero / no quiero o cantar según el puntaje.

Responde quiero / no quiero o sube a retruco / vale cuatro según la fuerza real de las cartas que le quedan.

Pequeña pausa visual (~600–900 ms) antes de tirar carta o responder para que se sienta natural y no instantáneo.

5. Orden de construcción para no volver a romper nada
   Hito 1 (Base + Anotador): Fondo OLED #000000, navegación simple y anotador de fósforos real funcionando en ambos lados (15/30 pts).

Hito 2 (Motor + Cartas visuales): Mazo, jerarquía, bazas, pardas y máquina de estados de cantos (envido y truco/retruco/vale cuatro bloqueados correctamente) + cartas gráficas.

Hito 3 (Bot offline): Integrar el bot sobre el motor ya validado.

Hito 4 (Extras): expo-keep-awake, expo-haptics y reproductor de folclore argentino.
