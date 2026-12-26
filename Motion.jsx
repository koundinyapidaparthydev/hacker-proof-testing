import React from 'react'
import './motion.css'

// Illustrations are decorative. All review counts and outcomes are rendered as text too.
function Ink({ d, delay = 0 }) {
  return <path className="ink-line" style={{ '--delay': delay + 'ms' }} pathLength="1" d={d} fill="none"/>
}

function Papers({ seal, checks }) {
  return <>
    <g className="leaf leaf-left"><rect x="45" y="13" width="65" height="76" fill="#eceae4"/></g>
    <g className="leaf leaf-right"><rect x="64" y="12" width="63" height="74" fill="#ff6947"/></g>
    <g className="leaf">
      <path d="M53 7h50l16 16v58H53z" fill="#fff"/>
      <path d="M103 7v16h16" fill="#ff6947"/>
      {[32,47,62].map((y,i)=><g key={y}>
        {checks && <Ink d={`M62 ${y}l3 3 6-7`} delay={200+i*165}/>}
        <Ink d={`M${checks?77:63} ${y}H${106-i*4}`} delay={280+i*165}/>
      </g>)}
    </g>
    {seal && <g className="seal">
      <path d="M110 67l-5 24 11-6 9 7 3-23" fill="white"/>
      <circle cx="119" cy="62" r="17" fill="#ff6947"/>
      <circle cx="119" cy="62" r="11" fill="none"/>
    </g>}
  </>
}

export function Drawing({ kind }) {
  let drawing
  if (kind === 'learning') {
    drawing = <>
      <path fill="#ff6947" d="M15 24l70 9 70-9v58L85 89 15 82z"/>
      {[0,1].map(side=><g key={side} transform={side?'translate(170 0) scale(-1 1)':undefined}>
        <g className="book-page">
          <path d="M23 15q38-7 62 11v59Q62 68 23 74z" fill="white"/>
          {[31,43,55].map((y,i)=><Ink key={y} delay={260+100*i} d={`M34 ${y}q21-2 39 6`}/>)}
        </g>
      </g>)}
      <path className="ribbon" d="M117 13h14v34l-7-6-7 6z" fill="#ff6947"/>
    </>
  } else if (kind === 'settings') {
    drawing = [24,48,72].map((y,i)=><g key={y}>
      <Ink d={`M25 ${y}H145`} delay={i*70}/>
      <circle className="knob" style={{'--offset':i===1?'34px':'-24px','--delay':120*i+'ms'}}
        cx={[65,107,51][i]} cy={y} r="9" fill={i===1?'white':'#ff6947'}/>
    </g>)
  } else if (kind === 'assets') {
    drawing = [0,1,2].map(i=><path key={i} className="plate" style={{'--delay':i*110+'ms'}}
      d={`M24 ${59-17*i}l61-21 61 21-61 22z`} fill={['#ff6947','#eeeae2','white'][i]}/>)
  } else if (kind === 'lock') {
    drawing = <>
      <path className="shackle" d="M61 53V34a24 24 0 0 1 48 0v19" strokeWidth="8" fill="none"/>
      <rect x="48" y="39" width="74" height="48" rx="5" fill="#ff6947"/>
      <circle cx="85" cy="59" r="6" fill="white"/><path d="M85 65v7"/>
      <Ink d="M34 36l-9-7m9 23H21m115-16 9-7m-9 23h13" delay={500}/>
    </>
  } else {
    drawing = <Papers seal={kind==='certificates'} checks={kind==='actions'||kind==='assessments'}/>
  }
  return <svg className="page-drawing" viewBox="0 0 170 98" stroke="#232323" strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawing}</svg>
}

export function DecisionStrip({ summary }) {
  return <div className="decision-strip" aria-hidden="true">
    {summary.rows.map((row,index)=><i key={row.id} data-status={row.status}
      style={{'--delay':Math.min(index,14)*40+'ms'}}/>)}
  </div>
}
