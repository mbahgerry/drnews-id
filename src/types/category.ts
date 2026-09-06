export type Category = {
  title: string
  slug: string
}

export type CategoryGroup = Category & {
  posts: import('./article').ArticleCard[]
}
