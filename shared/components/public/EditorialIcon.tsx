import {
  Book,
  BookStack,
  Flower,
  Check,
  Copy,
  Download,
  Eye,
  Group,
  HomeSimple,
  InfoCircle,
  Link as LinkIcon,
  Mail,
  Megaphone,
  Menu,
  NavArrowDown,
  NavArrowLeft,
  NavArrowRight,
  PageLeft,
  PageRight,
  DotsGrid3x3,
  Minus,
  Plus,
  Expand,
  Collapse,
  Palette,
  Pin,
  PrintingPage,
  Search,
  Send,
  ShareAndroid,
  ShieldCheck,
  Shirt,
  Xmark,
} from "iconoir-react";

const icons = {
  book: Book,
  archive: BookStack,
  beauty: Flower,
  check: Check,
  copy: Copy,
  download: Download,
  views: Eye,
  people: Group,
  home: HomeSimple,
  info: InfoCircle,
  link: LinkIcon,
  mail: Mail,
  advertise: Megaphone,
  menu: Menu,
  down: NavArrowDown,
  left: NavArrowLeft,
  right: NavArrowRight,
  first: PageLeft,
  last: PageRight,
  grid: DotsGrid3x3,
  minus: Minus,
  plus: Plus,
  expand: Expand,
  collapse: Collapse,
  culture: Palette,
  pin: Pin,
  print: PrintingPage,
  search: Search,
  send: Send,
  share: ShareAndroid,
  privacy: ShieldCheck,
  fashion: Shirt,
  close: Xmark,
};
export type EditorialIconName = keyof typeof icons;

/** One fine-stroke family for the public publication; labels belong to controls. */
export function EditorialIcon({
  name,
  size = 22,
  className = "",
}: {
  name: EditorialIconName;
  size?: number;
  className?: string;
}) {
  const Icon = icons[name];
  return (
    <Icon
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      strokeWidth={1.5}
      className={`editorial-icon ${className}`}
    />
  );
}

export function iconForRoute(href: string): EditorialIconName {
  if (href.includes("fashion")) return "fashion";
  if (href.includes("beauty")) return "beauty";
  if (href.includes("culture")) return "culture";
  if (href.includes("living")) return "home";
  if (href.includes("about") || href.includes("collaboration")) return "people";
  if (href.includes("contact")) return "mail";
  if (href.includes("advertise")) return "advertise";
  if (href.includes("where-to-find")) return "pin";
  if (href.includes("subscribe")) return "print";
  if (href.includes("archive")) return "archive";
  if (href.includes("privacy") || href.includes("agreement")) return "privacy";
  return "book";
}
