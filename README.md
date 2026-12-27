# KOKORO Love — Regala lo que sientes

> *«Cuando el detalle nace del corazón, el momento florece para siempre.»*

Tienda virtual profesional y sistema de gestión comercial para **Kokoro Love** (Guayaquil, Ecuador): arreglos florales, detalles en madera grabada, chocolates artesanales, desayunos sorpresa y combos personalizables.

## Stack Tecnológico

- **Astro** (SSR con adaptador `@astrojs/vercel`)
- **React 19 + TypeScript + Tailwind CSS v4**
- **TiDB Cloud** (MySQL compatible sobre TLS) + **Drizzle ORM**
- **Zod** (validación de formularios y API)
- **Lucide Icons**
- **WhatsApp Business** (pedidos personalizados integrados con registro automático en TiDB)

## Funcionalidades Principales

- **Tienda Pública**: Inicio editorial, catálogo interactivo con búsqueda/filtros por categoría y ocasión, estudio de personalización con vista previa de tarjeta dedicatoria en vivo, carrito deslizable y checkout con cupones y confirmación por WhatsApp.
- **Panel Administrativo (`/admin`)**: Autenticación segura con sesiones en TiDB, dashboard de ventas y alertas de inventario, CRUD completo de productos, categorías y promociones, gestión de pedidos y personalizaciones, directorio de clientes, registro de auditoría y **CMS en vivo** para editar textos, banner principal, paleta de colores, logotipo, WhatsApp y tarifas sin tocar código.

## Comandos Locales

```bash
npm install
npm run db:push   # Sincronizar tablas en TiDB Cloud
npm run db:seed   # Cargar catálogo inicial, promociones y admin
npm run dev       # Servidor de desarrollo
npm run build     # Build de producción para Vercel
```
