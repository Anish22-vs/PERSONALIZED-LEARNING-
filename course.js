// Each generator returns [prompt, numeric answer, worked explanation].
const courses = [
 ['Digital Logic','Binary','#e7dcff',
 'Binary and logic gates','Each place in a binary number represents a power of two. AND keeps a bit only when both inputs have it. XOR keeps a bit when exactly one input has it.',
 'For 6 (110) and 3 (011), AND gives 010 = 2. XOR gives 101 = 5.',
 n=>['Convert '+(n+3).toString(2)+' from binary to decimal.',n+3,'Add the active powers of two: '+[8,4,2,1].filter(x=>x&(n+3)).join(' + ')],
 n=>['Find the decimal result of '+(n+5)+' bitwise AND 11.',(n+5)&11,'Align '+(n+5).toString(2).padStart(4,'0')+' with 1011. Keep the shared ones.'],
 n=>['A 4-bit register holds '+(n+3)+'. XOR with 5, then shift right by one. What decimal value remains?',((n+3)^5)>>1,'XOR gives '+((n+3)^5)+'. Divide by two and drop the remainder.']],
 ['Computer Architecture','Cpu','#cdeee2',
 'Memory addressing','An address selects a location. With b address bits there are 2 to the power b distinct locations. Multiply locations by bytes per location to find total capacity.',
 'A memory with 8 address bits and 16-bit words holds 256 × 2 = 512 bytes.',
 n=>['How many distinct addresses can '+(n+2)+' bits encode?',2**(n+2),'Each bit doubles the count. Compute 2 to the power '+(n+2)+'.'],
 n=>['A memory has '+(n+3)+' address bits and 16 bits per location. Capacity in bytes?',2**(n+4),'Each of the '+2**(n+3)+' locations holds two bytes.'],
 n=>['A direct-mapped cache has '+2**(n+2)+' lines of 16 bytes each. For 32-bit byte addresses, how many tag bits?',26-n,'Subtract 4 offset bits and '+(n+2)+' index bits from 32.']],
 ['Signals & Systems','Waves','#ffdfc0',
 'Frequency and sampling','Frequency is cycles per second. Period in seconds is its reciprocal. For an ideally band-limited signal the Nyquist rate is twice the highest frequency. Practical sampling leaves extra margin.',
 'A 250 Hz tone has a 4 ms period. Its Nyquist rate is 500 samples per second.',
 n=>['A repeating signal completes '+(n+2)*10+' cycles in 2 seconds. Frequency in Hz?',(n+2)*5,'Divide the cycle count by two seconds.'],
 n=>['A signal has no frequency above '+(n+2)*125+' Hz. What is its Nyquist rate in samples/s?',(n+2)*250,'Double the maximum frequency.'],
 n=>['A '+(1100+n*80)+' Hz cosine is sampled at 2000 Hz. What baseband alias frequency appears in Hz?',900-n*80,'The tone is between half the sampling rate and the sampling rate. Subtract it from 2000 Hz.']],
 ['Embedded C','CodeXml','#d6e8ff',
 'Registers and bit masks','Number bits from zero at the right. The expression 1u << k selects bit k. Use OR to set bits, AND with an inverted mask to clear them, and XOR to toggle them.',
 'To set bit 2 of value 8, OR 1000 with 0100. The result is 1100 or 12.',
 n=>['What decimal value does 1u << '+n+' produce for a 32-bit unsigned int?',2**n,'Moving a 1 left by '+n+' places gives 2 raised to '+n+'.'],
 n=>['What is the decimal result of '+(n+16)+'u | (1u << 2)?',(n+16)|4,'Set bit 2 using the mask 4. Other bits keep their values.'],
 n=>['An 8-bit port starts at '+(n+51)+'. Clear bit 4, then toggle bit 1. Final decimal value?',((n+51)&~16)^2,'Clearing bit 4 gives '+((n+51)&~16)+'. XOR that value with 2.']],
 ['Circuit Analysis','CircuitBoard','#ffdfdf',
 'Voltage, current and resistance','Ohm’s law relates voltage, current and resistance through V = I × R. Series resistances add. In a series divider, a resistor receives a fraction of the supply proportional to its resistance.',
 'A 12 V source across 4 ohms gives 3 A. A series pair of 1 and 3 ohms divides 12 V into 3 V and 9 V.',
 n=>['A current of 2 A flows through '+(n+2)+' ohms. Voltage in V?',2*(n+2),'Multiply 2 A by '+(n+2)+' ohms.'],
 n=>['A '+(n+3)*5+' V supply drives 2 and 3 ohms in series. Current in A?',n+3,'Divide the supply voltage by the total resistance of 5 ohms.'],
 n=>['A '+(n+4)*3+' V supply feeds an unloaded divider with 2 kOhm above and 4 kOhm below. Voltage across the lower resistor in V?',(n+4)*2,'The lower resistor gets 4 / (2 + 4) of the supply.']],
 ['Digital Communication','Radio','#fbefbd',
 'Symbols and bit rate','A symbol represents one choice from a set of possible states. With M equally used states, where M is a power of two, each symbol carries log base 2 of M bits. Multiply by symbols per second for raw bit rate.',
 '16-QAM has 16 states, so each symbol carries 4 bits. At 1000 symbols per second it carries 4000 bits per second.',
 n=>['An alphabet has '+2**(n+1)+' states. How many bits can each symbol encode?',n+1,'Find the exponent that gives this count as a power of two.'],
 n=>['16-QAM runs at '+(n+1)*250+' symbols/s. Raw rate in bits/s?',(n+1)*1000,'Each symbol carries four bits. Multiply the symbol rate by four.'],
 n=>['64-QAM at '+(n+2)*100+' symbols/s uses a rate 1/2 code. With no other overhead, how many information bits/s?',(n+2)*300,'Six coded bits per symbol carry three information bits at code rate 1/2.']]
]
const levels=['Foundation','Intermediate','Challenge']
function question(topic,level,index) {
 const [prompt,answer,reason]=courses[topic][6+level](index)
 const step=Math.max(1,Math.floor(answer/5))
 const choices=[answer]
 for (let k=1;choices.length<4;k++){
   for(const sign of [-1,1]){
     const v=answer+k*step*sign
     if(v>=0 && choices.length<4) choices.push(v)
   }
 }
 return {prompt,answer,reason,choices}
}
