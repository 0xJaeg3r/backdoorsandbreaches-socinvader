// VERSION*/
// B&B - Engine.DSa.1.0
//

//UI Elements
function opendeckselector() {
    document.getElementById("myForm").style.display = "block";
    document.getElementById("deckselectoropen").style.display = "none";

    // Pre-select the current deck in the radio buttons
    const currentDeck = localStorage.getItem("deckKey") || "CoreV21";
    const deckRadioMap = {
      'CoreV1': 'corev1',
      'CoreV21': 'corev21',
      'CoreV3': 'corev3',
      'ICSOT': 'icsotV1'
    };
    const radioId = deckRadioMap[currentDeck];
    if (radioId) {
      const radio = document.getElementById(radioId);
      if (radio) {
        radio.checked = true;
      }
    }
  }
  
  function closedeckselector() {
    document.getElementById("myForm").style.display = "none";
      document.getElementById("deckselectoropen").style.display = "block";
  }
  //State is true means starting scenario
  function updatedeck(choice) {
          deck = choice;
          if (localStorage.getItem("deckKey") === null)
          {
            console.log("first time?");
            localStorage.setItem("deckKey", "CoreV21");
          }
          localStorage.setItem("deckKey", deck);
          //console.log(deck);
          loaddeck();

          // Notify AI Master of deck change so it can reload metadata
          if (window.AIMaster && typeof window.AIMaster.onDeckChanged === 'function') {
            window.AIMaster.onDeckChanged();
          }
  }
  
  var selecteddeck;
  
  //DECK LOADER
  async function loaddeck() {
    //console.log("loadDeck called with " + state);
  
  selecteddeck = localStorage.getItem("deckKey");
  //if it is null, that means it is the first time that we are entering the website, so let's just set it to the core deck
  if (selecteddeck === null)
  {
    selecteddeck = 'CoreV21';
  }
  console.log(selecteddeck);   
      if (selecteddeck == 'CoreV1'){
          cardlist = 'decks/CoreV1/carddb.json'
          }
      if (selecteddeck == 'CoreV21'){
          cardlist = 'decks/CoreV2.1/carddb.json'
          }
      if (selecteddeck == 'CoreV3'){
          cardlist = 'decks/CoreV3/carddb.json'
          }
      if (selecteddeck == 'ICSOT'){
          cardlist = 'decks/ICS-OT/carddb.json'
          }
  
          $.getJSON(cardlist, function(h) {
              $(a).html("<img class='full' src='"+h.red+"'>");
              $(b).html("<img class='full' src='"+h.yellow+"'>");
              $(c).html("<img class='full' src='"+h.brown+"'>");
              $(d).html("<img class='full' src='"+h.purple+"'>");
  
              $(inita).html("<img src='"+h.red+"'>");
              $(initb).html("<img src='"+h.yellow+"'>");
              $(initc).html("<img src='"+h.brown+"'>");
              $(initd).html("<img src='"+h.purple+"'>");
  
              $(e).html("<img style='width:200px;' src='"+h.grey+"'>")
  
              //update logo
              $(copyright).html("<a target='_blank' href='https://www.blackhillsinfosec.com/projects/backdoorsandbreaches'><div id='bb'></div></a><a target='_blank' href='https://www.blackhillsinfosec.com/'><div id='bh'></div></a><a target='_blank' href='"+h.link+"'><div class='sponsor' style=' background-image: url("+h.logo+");'></div></a>");
          });
        

  //console.log(cardlist)
  
  }
  