# demo-ui

The component library context: an Angular component library whose styling is expressed exclusively through a 3-tier design token system, and whose components are organized by atomic design level.

## Language

### Design tokens

**Design token**:
A named value that is the single source of truth for one visual property. Component styling is expressed only in terms of tokens, never literal values.
_Avoid_: variable, magic number, hard-coded style

**Reference tier**:
The lowest **Design token** tier: raw, meaning-free values (palette shades, spacing scales, radii). Consumed only by the **Semantic tier**.
_Avoid_: primitive, base tier, global tier

**Semantic tier**:
The middle **Design token** tier: role-based names that map **Reference tier** values to meaning. Holds one value set per **Theme**.
_Avoid_: abstract tier, alias tier

**Component tier**:
The topmost **Design token** tier: per-component names that default to **Semantic tier** values and allow component-scoped overrides.
_Avoid_: override tier, utility tier

**Theme**:
One complete set of **Semantic tier** values for a single visual mode. This library ships light and dark.
_Avoid_: skin, mode

**Styles entry**:
The single stylesheet the library ships that imports all three **Design token** tiers in order, giving a consumer the full system in one import.
_Avoid_: theme file, main.css

### Atomic design

**Atom**:
The smallest standalone **Component** in the library: a single interactive or presentational element that composes no other library component.
_Avoid_: element, base component, building block

**Molecule**:
A self-contained widget that composes **Atoms** into one functional unit.
_Avoid_: composite, compound component

**Organism**:
A page-section-level composition of **Molecules** and **Atoms**. Not yet built here; the level is reserved for future growth.
_Avoid_: section, block, layout

### Links

**Internal link**:
A **Link** whose href stays within this application (a relative path).

**External link**:
A **Link** whose href points outside this application (absolute or protocol-relative URL), visually marked with an icon placed in front of the label so users can tell it apart at a glance.
_Avoid_: outbound link, offsite link
