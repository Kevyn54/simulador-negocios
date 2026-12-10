Parte de #1 (Spec: Simulador de Negocios CEDEMI v1)

**Bloqueado por:** {{H}}

## Qué construir

Emitir una Factura simulada desde una Venta, con fines de práctica.

## Criterios de aceptación

- [ ] Emitir la Factura con un clic desde una Venta activa (una Factura por Venta).
- [ ] Bloqueo con mensaje educativo si el Cliente es Consumidor Final y el total supera el tope configurado.
- [ ] Secuencial automático 001-001-000000001 y clave de acceso simulada de 49 dígitos con dígito verificador Módulo 11.
- [ ] Vista imprimible del RIDE con el sello "DOCUMENTO SIMULADO – SIN VALIDEZ TRIBUTARIA".
- [ ] Si se anula la Venta, la Factura pasa a estado Anulada.
- [ ] Pruebas en la API de la clave de acceso, el secuencial y el bloqueo.
