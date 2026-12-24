import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import TextAlign from "@tiptap/extension-text-align";
export function writingExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: {
        openOnClick: false,
        autolink: false,
        linkOnPaste: false,
        protocols: ["https"],
      },
    }),
    Highlight,
    TaskList,
    TaskItem,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Image.extend({ parseHTML: () => [] }).configure({ allowBase64: true }),
  ];
}
