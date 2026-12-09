# Generate, save and load mappings (omit CRN to generate X followed by six digits):
#   ./scripts/seed-ndelius-person.sh 12345
# Or generate a WireMock mappings file without loading it:
#   jq -n --arg crn 12345 -f scripts/ndelius-person.jq > wiremock_mappings/crn-12345.json
# Reload file mappings if WireMock is already running (discards admin-API-only mappings):
#   curl --fail-with-body -X POST http://localhost:9091/__admin/mappings/reset
# Covers NDeliusClient's CRN-based GETs, CPR probation lookup and Delius CRN search.

def httpMapping($method; $path; $body):
  {
    name: "\($method) \($path) for \($crn)",
    priority: 1,
    request: {
      method: $method,
      urlPath: $path
    },
    response: {
      status: 200,
      headers: {"Content-Type": "application/json"},
      jsonBody: $body
    }
  };

def mapping($suffix; $body):
  httpMapping("GET"; "/case/\($crn | @uri)\($suffix)"; $body);

if ($crn | type) != "string" or ($crn | length) == 0 then
  error("Supply a non-empty CRN using --arg crn <CRN>")
else
  {
    mappings: [
      mapping(""; {
        preferredLanguage: {code: "EN", description: "English"},
        personalCircumstances: [
          {
            type: {code: "REL", description: "Relationships"},
            subType: {code: "REL_SUB", description: "Relationships sub type"},
            updatedAt: "2026-03-12T14:25:00Z"
          }
        ],
        disabilities: [
          {
            type: {code: "BLN", description: "Blind"},
            updatedAt: "2026-03-12T14:25:00Z"
          }
        ],
        offenderPersonalityDisorder: {
          status: {code: "NO", description: "N/A"}
        }
      }),
      mapping("/offence-and-sentence"; [
        {
          eventId: 1,
          offence: {code: "001", description: "Example offence"},
          offenceSubCategory: {code: "00101", description: "Example offence subcategory"},
          outcome: {code: "CO", description: "Community order"},
          sentenceEndDate: null
        }
      ]),
      mapping("/home-office-interest"; {
        exists: false,
        notes: null
      }),
      mapping("/community-manager"; {
        crn: $crn,
        communityManager: {
          jobRole: "Probation practitioner",
          emailAddress: "jane.doe@example.com",
          pdu: "Northumberland",
          officeName: "Newcastle Office",
          name: {
            forename: "Jane",
            surname: "Doe"
          },
          teamPhoneNumber: "0123456789"
        }
      }),
      httpMapping("GET"; "/person/probation/\($crn | @uri)"; {
        cprUUID: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        firstName: "Alex",
        middleNames: "Albert",
        lastName: "River",
        dateOfBirth: "1988-01-01",
        disability: false,
        interestToImmigration: false,
        title: {code: "MR", description: "Mr"},
        sex: {code: "M", description: "Male"},
        religion: {code: "Christianity", description: "Christianity"},
        ethnicity: {code: "W1", description: "White British"},
        nationalities: [
          {code: "GBR", description: "British"},
          {code: "IRL", description: "Irish"}
        ],
        aliases: [],
        addresses: [
          {
            cprAddressId: "addr-probation-001",
            buildingNumber: "1",
            buildingName: null,
            thoroughfareName: "Test Street",
            dependentLocality: null,
            postTown: "Testville",
            county: null,
            postcode: "TE1 1ST",
            country: "England",
            startDate: "2020-03-15",
            endDate: null,
            comment: "Primary residence",
            noFixedAbode: false,
            typeVerified: true,
            status: {code: "M", description: "Main"},
            usages: [{code: "HOME", description: "Home", isActive: true}],
            contacts: [
              {type: {code: "TELEPHONE", description: "Telephone"}, value: "01234567890"},
              {type: {code: "MOBILE", description: "Mobile"}, value: "07700900001"},
              {type: {code: "EMAIL", description: "Email"}, value: "alex.river@example.com"}
            ]
          }
        ],
        identifiers: {
          crns: [$crn],
          prisonNumbers: [],
          pncs: ["2012/0052494Q"],
          cros: ["123456/24A"],
          nationalInsuranceNumbers: ["AA123456A"],
          driverLicenseNumbers: [],
          arrestSummonsNumbers: []
        }
      }),
      (httpMapping("POST"; "/delius/search"; [
        {
          previousSurname: null,
          offenderId: 123456,
          title: "Mr",
          firstName: "Alex",
          middleNames: ["Albert"],
          surname: "River",
          dateOfBirth: "1988-01-01",
          gender: "Male",
          otherIds: {
            crn: $crn,
            pncNumber: "PNC/1234567"
          },
          contactDetails: {
            address: {
              buildingName: "1",
              streetName: "Test Street",
              town: "Testville",
              postcode: "TE1 1ST"
            }
          },
          offenderProfile: {
            ethnicity: "White British",
            nationality: "British",
            secondaryNationality: "Irish",
            notes: "No additional notes",
            immigrationStatus: "Citizen",
            offenderLanguages: {
              primaryLanguage: "English",
              otherLanguages: ["French"],
              languageConcerns: "None",
              requiresInterpreter: false
            },
            religion: "None",
            offenderDetails: "Low risk",
            remandStatus: "Not on remand",
            previousConviction: {
              convictionDate: "2019-05-10",
              detail: {offence: "Theft", sentence: "Community order"}
            },
            riskColour: "GREEN",
            disabilities: [
              {
                disabilityId: 1,
                disabilityType: {code: "HEAR", description: "Hearing"},
                condition: {code: "MILD", description: "Mild"},
                startDate: "2020-01-01",
                endDate: null,
                notes: "Uses hearing aid"
              }
            ],
            provisions: [
              {
                provisionId: 2,
                provisionType: {code: "INT", description: "Interpreter"},
                category: {code: "LANG", description: "Language"},
                startDate: "2021-06-15",
                endDate: null,
                notes: "Available on request"
              }
            ]
          },
          offenderAliases: [],
          offenderManagers: [],
          softDeleted: false,
          currentDisposal: null,
          partitionArea: "N07",
          currentRestriction: false,
          restrictionMessage: null,
          currentExclusion: false,
          exclusionMessage: null,
          highlight: null,
          accessDenied: false,
          currentTier: "B1",
          activeProbationManagedSentence: true,
          mappa: null,
          probationStatus: null,
          age: 36
        }
      ]) | .request.bodyPatterns = [
        {matchesJsonPath: {expression: "$.crn", equalTo: $crn}}
      ])
    ]
  }
end
