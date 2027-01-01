/*
 * Words rise into place one after another.
 * Adapted from BlurText by React Bits (reactbits.dev), rewritten in plain CSS
 * without the blur or the motion dependency.
 *
 * MIT + Commons Clause License Condition v1.0
 * Copyright (c) 2026 David Haz
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify, merge,
 * publish, and distribute the Software as part of an application, website, or product,
 * subject to the following conditions: the above copyright notice and this permission
 * notice shall be included in all copies or substantial portions of the Software.
 * You may not sell, sublicense, or redistribute the components themselves, whether alone,
 * in a bundle, or as a ported version. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY
 * OF ANY KIND. Full text: github.com/DavidHDev/react-bits/blob/main/LICENSE.md
 */
import React from 'react';

const WordReveal = ({ text, play }) => {
  if (!play) return text;
  const words = text.split(' ');
  // long answers use a shorter step, so nothing takes longer than about half a second
  const step = Math.min(24, 420 / words.length);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <React.Fragment key={i}>
            <span className="chat__word" style={{ animationDelay: `${Math.round(i * step)}ms` }}>{w}</span>{' '}
          </React.Fragment>
        ))}
      </span>
    </>
  );
};

export default WordReveal;
