# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `S`       | Cambiar skin de la nave |

## Skins

Cinco skins de nave, todas disponibles desde el inicio: Clásica, Fósforo, Cian, Delta y Dorada. Cada una tiene color, llama, escudo y silueta propios. Pulsa `S` para pasar a la siguiente; el nombre aparece brevemente en pantalla. La skin elegida se mantiene al reiniciar tras GAME OVER.

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up de velocidad: al destruir un asteroide puede soltar un cuadrado (40 % por asteroide en todos los niveles). Recogerlo duplica la velocidad de la nave durante 5 s; recoger otro reinicia el tiempo y morir lo cancela. El HUD muestra el tiempo restante.
- Estrellas fugaces: aparece una cada 30 segundos de juego, en todos los niveles. Es pequeña, más rápida que un asteroide normal (1.1x en el nivel 1, sube hasta 2x en el nivel 15) y lleva el nombre de un asteroide real encima, con color fijo por nombre. Al destruirla da una recompensa al azar: vida extra (máximo 5), +500 puntos, velocidad de nave (5 s), escudo (5 s) o balas rápidas (5 s). El escudo se muestra como un círculo alrededor de la nave y se rompe al primer choque con un asteroide, que se destruye sin puntos.
