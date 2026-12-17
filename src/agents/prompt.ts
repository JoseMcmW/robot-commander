/** Prompt compartido por el cliente (desarrollo local) y la función serverless (demo online). */
export const buildPrompt = (command: string) => `Clasifica la orden para un robot móvil. Responde solo con un objeto JSON, con una de estas formas:
{"kind":"move","direction":"forward"|"backward","steps":1-20}
{"kind":"turn","direction":"left"|"right","degrees":1-360}
{"kind":"stop"}
{"kind":"go_to","target":"<clase COCO-SSD en inglés, p. ej. bottle, cell phone>"|null,"color":"red"|"blue"|"green"|"yellow"|null}
{"kind":"face","target":"<clase COCO-SSD en inglés>"|null,"color":"red"|"blue"|"green"|"yellow"|null}
{"kind":"unknown"}
Usa "face" para girar hacia o mirar un objeto sin avanzar, y "go_to" para desplazarse hasta él.
Usa "unknown" si no es una orden para el robot.
Orden: ${JSON.stringify(command)}`;
