# demo-ui

The component library context: an Angular component library whose styling is expressed exclusively through a 3-tier design token system, and whose components are organized by atomic design level. The repository also hosts the RealWorld demo application that consumes the library; its domain vocabulary is recorded under Publishing domain below.

## Language

### Design tokens

**Design token**:
A named value that is the single source of truth for one visual property. Component styling is expressed only in terms of tokens, never literal values — the one exception is structural hairline geometry, codified in ADR 0001.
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
A visual mode with its own complete, resolved value set for every **Semantic tier** name. This library ships light and dark.
_Avoid_: skin, mode

**Brand**:
A visual identity: one complete set of **Reference tier** and **Semantic tier** values. Independent of **Theme** — every Brand supplies its own light and dark **Theme**. Swapping Brands changes no **Component** and no **Component tier** token.
_Avoid_: theme, skin, white-label

**Styles entry**:
The single stylesheet the library ships that imports all three **Design token** tiers in order and sets the root typeface from the **Semantic tier**, giving a consumer the full system in one import.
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

**Confirm dialog**:
A **Molecule** that interrupts the page to ask whether an action should go ahead, and resolves as either a confirmation or a cancellation. Any way of dismissing it without confirming counts as a cancellation.
_Avoid_: modal, popup, prompt, alert

### Surfaces

**Variant**:
One of the library's shared surface intents — default, secondary, outline, ghost, destructive. Every **Atom** that renders a Button-style surface offers this same set, so the surfaces cannot drift apart between components.
_Avoid_: style, theme, skin

**Size**:
One of a fixed set of densities for a surface. **Button** offers sm, md and lg; **Link** has none of its own — its geometry is fixed by **Component tier** tokens.
_Avoid_: scale, dimension

### Links

**Internal link**:
A **Link** whose href stays within this application (a relative path).

**External link**:
A **Link** whose href points outside this application (absolute or protocol-relative URL), visually marked with an icon placed in front of the label so users can tell it apart at a glance.
_Avoid_: outbound link, offsite link

### Publishing domain

**User**:
An authenticated account: the entity you register and sign in as on the API, represented by a JWT.
_Avoid_: account, customer, member

**Profile**:
A **User**'s public face — display name, bio and image — as the API exposes it. **Articles** and **Comments** name their author as a **Profile**, never as a **User**.
_Avoid_: persona, identity

**Article**:
A published work with a title, description, markdown body and **Tag** list, written by a **Profile** and carrying **Comments**.
_Avoid_: post, story, blog post

**Comment**:
A short reply attached to an **Article**; only the **Profile** that wrote it may delete it.
_Avoid_: reply, response, feedback

**Tag**:
A short label attached to an **Article**; the home list can be filtered by **Tag**.
_Avoid_: label, category, keyword

**Feed**:
The list of **Articles** written by the **Profiles** you follow, as distinct from the global list of all **Articles**.
_Avoid_: timeline, stream

**Favorite**:
The state in which a **User** has marked an **Article** as liked, surfaced publicly as a count.
_Avoid_: like, star, heart

**Following**:
The relationship from one **User** to another **User**'s **Profile**, which populates the follower's **Feed**.
_Avoid_: subscribe, friend, connection
