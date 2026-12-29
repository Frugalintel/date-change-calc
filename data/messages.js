/* MESSAGES
   The text copied by the copy buttons. Edit the wording between the ` marks,
   then raise the number after data/messages.js?v= in index.html.

   These words are filled in for you:
     {pack}  {load}  {rdd}      the dates
     {earliest}  {latest}       the pickup spread
     {days}                     transit days

   A line with {pack} in it is left out when there is no pack date.
   `about` says on the Copy button who has to do what. `spread` and `planned` are the two answers that lead to a message.
   If a message needs different wording without a pack date, add it as textNoPack. */
const MESSAGES = [
    {
        id: 'simple',
        name: 'Basic',
        about: 'Dates only',
        text: `Pack: {pack}
Pickup: {load}
RDD: {rdd}`
    },
    {
        id: 'osnp',
        name: 'OSNP',
        spread: 'out', planned: 'no',
        about: 'JPPSO: adjust the spread',
        text: `Hello,

The agent(s) can accommodate your requested date change. Your new dates are as follows-

Pack: {pack}
Load: {load}
RDD: {rdd}

JPPSO, please update DPS to reflect the Earliest Pickup Date of {earliest} and Latest Pickup Date of {latest}`
    },
    {
        id: 'osp',
        name: 'OSP',
        spread: 'out', planned: 'yes',
        about: 'JPPSO: DPS, GBL, spread override',
        text: `Hello,

The agent(s) can accommodate your requested date change. Your new dates are as follows-

Pack: {pack}
Load: {load}
RDD: {rdd}

JPPSO, please update the planned dates in DPS and on GBL as well as issue the spread override due to member/base convenience.`
    },
    {
        id: 'isp',
        name: 'ISP',
        spread: 'in', planned: 'yes',
        about: 'JPPSO: update DPS and GBL',
        text: `Hello,

The agent(s) can accommodate your requested date change. Your new dates are as follows-

Pack: {pack}
Load: {load}
RDD: {rdd}

JPPSO, please update the planned dates in DPS and on GBL.`
    },
    {
        id: 'isnp',
        name: 'ISNP',
        spread: 'in', planned: 'no',
        about: 'Member only',
        text: `Hello,

The agent(s) can accommodate your requested date change. Your new dates are as follows-

Pack: {pack}
Load: {load}
RDD: {rdd}`
    },
    {
        id: 'dpsr',
        name: 'DPSR',
        about: 'Note for DPS Remarks',
        text: `This shipment will now Pack {pack} and Load {load}, per member request.`,
        textNoPack: `This shipment will now Load {load}, per member request.`
    }
];

/* The answer to the agent, copied by the small button in the message box, whichever type is chosen.
   It stands apart from the list above, so it gets no message key, no Alt number and no &format= link.
   The same words in braces work here. */
const AGENT_REPLY = {
    id: 'agent',
    name: 'Agent reply',
    text: `Hello,

The member has agreed to the dates below-

Pack: {pack}
Pickup: {load}
RDD: {rdd}

Please note the RDD may have changed.`
};
