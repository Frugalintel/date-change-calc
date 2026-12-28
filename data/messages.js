/* MESSAGES
   The text copied by the copy button. Edit the wording between the ` marks,
   then raise the number after data/messages.js?v= in index.html.

   These words are filled in for you:
     {pack}  {load}  {rdd}      the dates
     {earliest}  {latest}       the pickup spread
     {days}                     transit days

   A line with {pack} in it is left out when there is no pack date.
   If a message needs different wording without a pack date, add it as textNoPack. */
const MESSAGES = [
    {
        id: 'simple',
        name: 'Basic',
        text: `Pack: {pack}
Pickup: {load}
RDD: {rdd}`
    },
    {
        id: 'osnp',
        name: 'OSNP',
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
        text: `Hello,

The agent(s) can accommodate your requested date change. Your new dates are as follows-

Pack: {pack}
Load: {load}
RDD: {rdd}`
    },
    {
        id: 'dpsr',
        name: 'DPSR',
        text: `This shipment will now Pack {pack} and Load {load}, per member request.`,
        textNoPack: `This shipment will now Load {load}, per member request.`
    }
];
