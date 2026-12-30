import type {StructureResolver} from 'sanity/structure'

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      // Singleton: one fixed document, not a creatable list.
      S.listItem()
        .title('Web Settings')
        .id('webSettings')
        .child(
          S.document().schemaType('webSettings').documentId('webSettings')
        ),
      // Singleton: one fixed document, not a creatable list.
      S.listItem()
        .title('Brief')
        .id('preBriefSettings')
        .child(
          S.document().schemaType('preBriefSettings').documentId('preBriefSettings')
        ),
      // Singleton: one fixed document, not a creatable list.
      S.listItem()
        .title('About me')
        .id('aboutMe')
        .child(S.document().schemaType('aboutMe').documentId('aboutMe')),
      S.divider(),
      ...S.documentTypeListItems().filter(
        (item) => !['webSettings', 'preBriefSettings', 'aboutMe'].includes(item.getId() ?? '')
      ),
    ])
