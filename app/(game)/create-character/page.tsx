"use client";

import CreateCharacterProvider from "./_components/CreateCharacterProvider";
import PageContent from "./_components/PageContent";
import Image from "next/image";

const CreateCharacter = () => {
  return (
    <CreateCharacterProvider>
      <div className="w-full min-h-dvh relative m-auto p-3 pt-16 flex flex-col justify-center">
        <Image
          src="/images/background/create_charater_bg.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/* Dim the wall so the form stays readable */}
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative flex flex-col gap-2 w-full">
          <h1 className="title font-bold text-3xl text-center text-white drop-shadow">Create Your Character</h1>
          <PageContent />
        </div>
      </div>
    </CreateCharacterProvider>
  );
};

export default CreateCharacter;
