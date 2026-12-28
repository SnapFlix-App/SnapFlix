"use client";

import useBreakpoints from "@/hooks/useBreakpoints";
import { Accordion, AccordionItem } from "@heroui/react";
import { FAQS } from "./faqs";

const FAQ = () => {
  const { mobile } = useBreakpoints();

  return (
    <Accordion
      variant="splitted"
      isCompact={mobile}
      className="px-0"
      itemClasses={{
        base: "bg-[#161618] border border-white/8 shadow-none px-1",
        title: "text-sm font-semibold text-white md:text-base",
        content: "text-sm leading-relaxed text-zinc-400 pb-4",
        trigger: "py-4",
        indicator: "text-zinc-400",
      }}
    >
      {FAQS.map(({ displayTitle, description }) => (
        <AccordionItem key={displayTitle} aria-label={displayTitle} title={displayTitle}>
          {description}
        </AccordionItem>
      ))}
    </Accordion>
  );
};

export default FAQ;
