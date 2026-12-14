import { HomeBlog } from "./HomeBlog";
import { HomeCalculatorCta } from "./HomeCalculatorCta";
import {
  Fragment,
  Children,
  cloneElement,
  isValidElement,
  type ReactNode,
  type ReactElement,
} from "react";
import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { readConfiguration } from "@/lib/cms/configuration";
import { defaultHomepage, type Homepage } from "@/lib/cms/management-model";
import styles from "./CmsHomepage.module.css";
import { VideoHero } from "./VideoHero";
// Keep the site's original markup and styles; replace only explicitly edited
// heading/lead/first action/photo inside an existing block's React tree.
function editOriginal(
  original: ReactNode,
  block: Homepage["blocks"][number],
  locale: Locale,
): ReactNode {
  let heading = false,
    lead = false,
    action = false,
    image = false;
  function walk(node: ReactNode): ReactNode {
    if (!isValidElement(node)) return node;
    const el = node as ReactElement<Record<string, unknown>>;
    const props = { ...el.props };
    if (el.type === HomeBlog || el.type === HomeCalculatorCta) {
      heading = true;
      lead = true;
      action = true;
      return cloneElement(el, {
        content: {
          title: block.title[locale],
          description: block.description[locale],
          button: block.button[locale],
          href: block.href,
        },
      });
    }
    if (el.type === VideoHero) {
      heading = true;
      lead = true;
      action = true;
      image = true;
      return cloneElement(el, {
        editorOverride: {
          title: block.title[locale],
          lead: block.description[locale],
          button: block.button[locale],
          href: block.href,
          image: block.image,
        },
      });
    }
    if ((el.type === "h1" || el.type === "h2") && !heading) {
      heading = true;
      if (block.title[locale]) props.children = block.title[locale];
    } else if (el.type === "p" && !lead) {
      lead = true;
      if (block.description[locale]) props.children = block.description[locale];
    } else if ((el.type === Link || el.type === "a") && !action) {
      action = true;
      if (block.button[locale]) props.children = block.button[locale];
      if (block.href) props.href = block.href;
    } else if (el.type === Image && !image) {
      image = true;
      if (block.image) {
        props.src = block.image;
        props.unoptimized = block.image.startsWith("/media/");
      }
    }
    if (props.children === el.props.children && el.props.children)
      props.children = Children.map(el.props.children as ReactNode, walk);
    return cloneElement(el, props);
  }
  const edited = Children.map(original, walk);
  const extraTitle = !heading && block.title[locale],
    extraDescription = !lead && block.description[locale],
    extraButton = !action && block.button[locale] && block.href,
    extraImage = !image && block.image;
  const result = (
    <>
      {(extraTitle || extraDescription || extraButton || extraImage) && (
        <section className="garden-block garden-block-cream px-4 py-10">
          <div className="mx-auto max-w-6xl text-center">
            {extraTitle && <h2 className="text-3xl font-bold">{extraTitle}</h2>}
            {extraDescription && (
              <p className="mx-auto mt-4 max-w-3xl text-lg">
                {extraDescription}
              </p>
            )}
            {extraImage && (
              <div className="relative mx-auto my-6 aspect-video max-w-3xl">
                <Image
                  src={block.image}
                  alt={block.title[locale] || "BG GREEN YARD"}
                  fill
                  sizes="100vw"
                  className="rounded-3xl object-contain"
                  unoptimized={block.image.startsWith("/media/")}
                />
              </div>
            )}
            {extraButton && (
              <Link className="garden-button mt-6" href={block.href}>
                {block.button[locale]}
              </Link>
            )}
          </div>
        </section>
      )}
      {edited}
    </>
  );

  if (block.background === "original") return result;
  return (
    <div
      className={styles.background}
      style={
        {
          "--cms-block-background":
            block.background === "forest"
              ? "var(--brand)"
              : block.background === "sage"
                ? "#edf3e9"
                : "#faf6ec",
        } as React.CSSProperties
      }
    >
      {result}
    </div>
  );
}
export async function CmsHomepage({
  locale,
  blocks,
  draft = false,
}: {
  locale: Locale;
  blocks: Record<string, ReactNode>;
  draft?: boolean;
}) {
  const layout = ((await readConfiguration("homepage", draft)) ||
    defaultHomepage) as Homepage;
  return (
    <>
      {draft && (
        <aside className="bg-amber-100 p-4 text-center font-bold text-amber-950">
          {locale === "bg"
            ? "Преглед на чернова — само за администратор"
            : "Draft preview — administrator only"}
        </aside>
      )}
      {layout.blocks
        .filter((b) => b.visible)
        .map((block) => {
          if (Object.hasOwn(blocks, block.type) && blocks[block.type])
            return (
              <Fragment key={block.id}>
                {editOriginal(blocks[block.type], block, locale)}
              </Fragment>
            );
          const title = block.title[locale],
            description = block.description[locale],
            button = block.button[locale];
          if (!title && !description && !button && !block.image) return null;
          const color =
            block.background === "forest"
              ? "garden-block-forest bg-brand text-white"
              : block.background === "sage"
                ? "garden-block-sage"
                : "garden-block-cream";
          return (
            <section
              key={block.id}
              className={`garden-block ${color} px-4 py-12 md:py-20`}
            >
              <div className="mx-auto max-w-6xl text-center">
                {title && (
                  <h2 className="text-3xl font-bold md:text-4xl">{title}</h2>
                )}
                {description && (
                  <p className="mx-auto mt-5 max-w-3xl whitespace-pre-wrap text-lg">
                    {description}
                  </p>
                )}
                {block.image && (
                  <div className="relative mx-auto my-8 aspect-video max-w-4xl">
                    <Image
                      src={block.image}
                      alt={title || "BG GREEN YARD"}
                      fill
                      sizes="100vw"
                      className="rounded-3xl object-contain"
                      unoptimized={block.image.startsWith("/media/")}
                    />
                  </div>
                )}
                {button && block.href && (
                  <Link href={block.href} className="garden-button mt-6">
                    {button}
                  </Link>
                )}
              </div>
            </section>
          );
        })}
    </>
  );
}
