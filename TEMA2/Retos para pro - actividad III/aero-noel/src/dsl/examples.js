/**
 * Programas de ejemplo del lenguaje NOEL.
 *
 * A y B son los escenarios de la actividad; MIN es el ejemplo mínimo de la
 * sección 8.1 de la especificación.
 */

export const EXAMPLES = {
  A: `// ESCENARIO A: patrulla acotada, evasion y bateria critica
navidad PatrullaNoel!
carta ^bateria_min := 18 %!
ventisca := 3.5 m!
carta alt := 5 m!
carta techo := 9 m!
carta x := 0 m!
carta avance := 3 m!
carta tope := 30 m!
carta dir := 1!
carta activa := bueno!
armar_motores!
despegar(5 m)!
mientras activa hacer
  si leer_bateria() < ^bateria_min entonces
    lista_santa("Bateria critica: retorno a base", leer_bateria())!
    activar_retorno_base()!
    activa := malo!
  sino_si distancia_obstaculo() < ventisca entonces
    lista_santa("Obstaculo cercano: ascenso compensatorio", leer_altitud())!
    alt := techo!
    mover_a(x, 0 m, alt)!
  sino
    si x >= tope entonces
      dir := -1!
    sino_si x <= 0 m entonces
      dir := 1!
    fin_si
    x := x + avance * dir!
    mover_a(x, 0 m, alt)!
  fin_si
fin_mientras
lista_santa("Mision finalizada con seguridad")!
aterrizar_seguro!
fin_navidad`,

  B: `// ESCENARIO B: entrega con plan alternativo
navidad EntregaAlternativa!
carta ^bateria_min := 25 %!
ventisca := 3.5 m!
chimenea &casa_lucia := (30 m, 20 m, 11 m)!
regalo "Bicicleta roja", 4.5 kg!
armar_motores!
despegar(11 m)!
si leer_bateria() >= ^bateria_min y distancia_obstaculo() > ventisca entonces
  mover_a(&casa_lucia)!
  liberar_carga()!
  lista_santa("Regalo entregado", leer_altitud())!
sino
  plan_elfo
    lista_santa("Plan alternativo: regreso a base")!
  fin_plan_elfo
fin_si
mover_a(polo_norte)!
aterrizar_seguro!
fin_navidad`,

  MIN: `// Entrega basica de Santa (ejemplo 8.1)
navidad EntregaSanta!
carta ^bateria_min := 25 %!
ventisca := 3.5 m!
chimenea &casa_lucia := (120 m, 45 m, 30 m)!
regalo "Bicicleta roja", 4.5 kg!
armar_motores!
despegar(30 m)!
si leer_bateria() >= ^bateria_min y distancia_obstaculo() > ventisca entonces
  mover_a(&casa_lucia)!
  liberar_carga()!
  lista_santa("Regalo entregado", leer_altitud())!
sino
  plan_elfo
    mover_a(polo_norte)!
    aterrizar_seguro!
  fin_plan_elfo
  cancelar_navidad!
fin_si
mover_a(polo_norte)!
aterrizar_seguro!
fin_navidad`,
};
