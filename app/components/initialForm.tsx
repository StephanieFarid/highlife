"use client"

import React, { useState } from 'react';
  

const initialForm = () => {
  return (

    function UserInputForm() {
        const [names, setNames] = useState('');
        const [ unit, setUnit] =useState('');
        const [ linescleared, setLinescleared] =useState('');
        const [ date, setDate] =useState('');
        const [ work, setWork] =useState('');
        const [ signature, setSignature] =useState('');
      }


    <div>
        <label htmlFor="name-input">Name: </label>
        <input
        id="names"
        type="text"
        value={names}
        onChange={(e) => setNames(e.target.value)}
      />
        <div>
            Unit number:
        </div>
        <div>
            Lines Cleaned on:
        </div>
        <div>
            Date:
        </div>
        <div>
            Work Performed:
        </div>
        <div>
            Signature of Contractor:
        </div>
    </div>
  )
}

export default initialForm