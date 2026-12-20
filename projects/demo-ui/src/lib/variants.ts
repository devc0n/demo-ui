/**
 * The surface intent shared by the library's interactive atoms that render
 * Button-style surfaces (Button and Link), following the shadcn variant
 * system. One union keeps the two atoms' variant sets from drifting apart;
 * each atom re-exports it under its own name (ButtonVariant, LinkVariant).
 */
export type Variant = 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive';
